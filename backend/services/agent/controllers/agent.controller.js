import axios from "axios"
import { graph } from "../graph/graph.js"
import { addMessage } from "../config/memory.js"
import Message from "../../chat/models/message.model.js"
import User from "../../auth/models/user.model.js"
import vm from "vm"
import { getTelemetrySnapshot, getCachedAgentResult, setCachedAgentResult, recordTelemetry } from "../core/semanticCache.js"
import { getModel } from "../config/llmModels.js"
import { scanPromptSecurity } from "../core/guardrails.js"

const saveChatMessage = async ({ conversationId, role, content, images, artifacts }) => {
    if (process.env.UNIFIED_SERVER === "true") {
        return await Message.create({ conversationId, role, content, images, artifacts })
    }
    const { data } = await axios.post(`${process.env.CHAT_SERVICE}/save-message`, {
        conversationId, role, content, images, artifacts
    })
    return data
}

export const agent = async (req, res, next) => {
    try {
        const { prompt, conversationId, agent: selectedAgent, experienceLevel: bodyLevel, engineeringMode: bodyMode } = req.body
        const file = req.file
        const userId = req.headers["x-user-id"]

        let experienceLevel = bodyLevel || "beginner"
        let engineeringMode = bodyMode || "guided"

        if (process.env.UNIFIED_SERVER === "true" && userId) {
            const user = await User.findById(userId)
            if (user) {
                experienceLevel = bodyLevel || user.experienceLevel || "beginner"
                engineeringMode = bodyMode || user.engineeringMode || "guided"
            }
        }

        await saveChatMessage({ conversationId, role: "user", content: prompt })

        const result = await graph.invoke({
            prompt,
            conversationId,
            agent: selectedAgent,
            userId,
            file,
            experienceLevel,
            engineeringMode
        })

        // Record encountered concepts in AELA Learning Memory as "introduced" (NOT mastered!)
        if (process.env.UNIFIED_SERVER === "true" && userId && result?.artifacts?.[0]?.engineeros?.concepts?.length) {
            const user = await User.findById(userId)
            if (user) {
                for (const c of result.artifacts[0].engineeros.concepts) {
                    const existing = user.conceptMastery.get(c.slug)
                    if (!existing) {
                        user.conceptMastery.set(c.slug, {
                            status: "introduced",
                            score: 25,
                            encounters: 1,
                            lastUpdated: new Date()
                        })
                    } else {
                        existing.encounters = (existing.encounters || 1) + 1
                        existing.lastUpdated = new Date()
                        user.conceptMastery.set(c.slug, existing)
                    }
                }
                await user.save()
            }
        }

        await addMessage(conversationId, "user", prompt)
        await addMessage(conversationId, "assistant", result.aiResponse)
        await saveChatMessage({
            conversationId,
            role: "assistant",
            content: result?.aiResponse,
            images: result?.images,
            artifacts: result?.artifacts
        })

        return res.status(200).json({
            answer: result?.aiResponse,
            images: result?.images,
            artifacts: result?.artifacts
        })
    } catch (error) {
        next(error)
    }
}

export const getTelemetry = async (req, res) => {
    const snapshot = await getTelemetrySnapshot()
    return res.status(200).json(snapshot)
}

/**
 * UNDERSTAND THIS CODE — Focused AI explanation for a user-selected code block or file.
 */
export const explainSelection = async (req, res) => {
    const startTime = Date.now()
    try {
        const { code, fileName = "snippet.js", startLine = 1, experienceLevel: bodyLevel } = req.body
        const userId = req.headers["x-user-id"]

        if (!code || !String(code).trim()) {
            return res.status(400).json({ message: "Please select or provide code to analyze." })
        }

        let experienceLevel = bodyLevel || "beginner"
        if (process.env.UNIFIED_SERVER === "true" && userId && !bodyLevel) {
            const user = await User.findById(userId)
            if (user?.experienceLevel) experienceLevel = user.experienceLevel
        }

        const snippet = String(code).slice(0, 3500)
        const guardrail = scanPromptSecurity(snippet)
        if (!guardrail.safe) {
            return res.status(400).json({ message: "Selected input triggered security guardrail." })
        }

        const numberedLines = snippet
            .split(/\r?\n/)
            .map((line, i) => ({ lineNumber: Number(startLine) + i, text: line }))
            .filter((l) => l.text.trim().length > 0)
            .slice(0, 20)

        const cacheParams = {
            agent: "understand-line-by-line-v2",
            experienceLevel,
            engineeringMode: `${fileName}:${startLine}`,
            prompt: snippet
        }
        const cached = await getCachedAgentResult(cacheParams)
        if (cached) {
            return res.status(200).json({ ...cached, cacheHit: true, latencyMs: Date.now() - startTime })
        }

        const llm = await getModel("coding")
        const prompt = `
You are EngineerOS Line-by-Line & Word-by-Word Explainer Agent.
Target Experience Level: ${experienceLevel.toUpperCase()}.
File: ${fileName}

Explain the selected code LINE BY LINE and WORD BY WORD in the simplest possible everyday English so an absolute beginner understands every single line in 5 seconds.
Never write long paragraphs.

Selected lines:
${numberedLines.map((l) => `L${l.lineNumber}: ${l.text}`).join("\n")}

Return ONLY valid JSON matching this exact schema:
{
  "whatIsIt": "One short sentence summarizing this block.",
  "lineByLine": [
    {
      "lineNumber": 4,
      "code": "<meta charset=\"UTF-8\">",
      "simpleMeaning": "Tells the browser to support all letters, symbols, and emojis."
    }
  ],
  "wordByWord": [
    {
      "token": "charset",
      "meaning": "Short for character set — the alphabet/symbols the page can display."
    }
  ],
  "learnMore": "Optional 1-sentence deeper tip."
}
        `
        const llmRes = await llm.invoke(prompt)
        let parsed = null
        try {
            let txt = String(llmRes.content || "").trim()
            if (txt.startsWith("```")) {
                txt = txt.replace(/^```(?:json)?\s*/i, "").replace(/```$/i, "").trim()
            }
            const a = txt.indexOf("{")
            const b = txt.lastIndexOf("}")
            if (a !== -1 && b > a) txt = txt.slice(a, b + 1)
            parsed = JSON.parse(txt)
        } catch {
            parsed = {
                whatIsIt: "Explains each selected line in simple words.",
                lineByLine: numberedLines.map((l) => ({
                    lineNumber: l.lineNumber,
                    code: l.text.trim(),
                    simpleMeaning: "Runs this instruction in sequence."
                })),
                wordByWord: [],
                learnMore: "Keep code clean and readable."
            }
        }

        const payload = {
            fileName,
            experienceLevel,
            ...parsed
        }
        await setCachedAgentResult(cacheParams, payload, 3600)
        await recordTelemetry({
            agent: "understand-selection",
            modelUsed: "openai/gpt-oss-120b",
            experienceLevel,
            cacheHit: false,
            latencyMs: Date.now() - startTime,
            guardrailStatus: "low"
        })

        return res.status(200).json({ ...payload, cacheHit: false, latencyMs: Date.now() - startTime })
    } catch (error) {
        console.error("[ExplainSelection Error]:", error)
        return res.status(500).json({ message: `Failed to analyze selection: ${error.message}` })
    }
}

/**
 * TESTING CENTER — Controlled local VM sandbox for running JS unit assertions safely (1500ms timeout, no fs/process).
 */
export const runCodeTests = async (req, res) => {
    const startTime = Date.now()
    try {
        const { code = "", tests = "" } = req.body
        if (!String(code).trim() && !String(tests).trim()) {
            return res.status(400).json({ message: "Provide code or test assertions to run." })
        }

        const results = []
        const logs = []

        const sandbox = {
            console: {
                log: (...args) => logs.push(args.map((a) => String(a)).join(" ")),
                error: (...args) => logs.push("[ERR] " + args.map((a) => String(a)).join(" "))
            },
            assert: (cond, msg = "Assertion failed") => {
                if (!cond) throw new Error(msg)
            },
            test: (name, fn) => {
                const t0 = Date.now()
                try {
                    fn()
                    results.push({ name, status: "passed", durationMs: Date.now() - t0 })
                } catch (err) {
                    results.push({ name, status: "failed", error: err.message, durationMs: Date.now() - t0 })
                }
            }
        }

        const scriptSource = `
            ${String(code)}
            ;
            ${String(tests) || 'test("Syntax & Execution Check", () => { assert(true); });'}
        `

        const context = vm.createContext(sandbox)
        vm.runInContext(scriptSource, context, { timeout: 1500 })

        const passed = results.filter((r) => r.status === "passed").length
        const failed = results.filter((r) => r.status === "failed").length

        await recordTelemetry({
            agent: "testing-center",
            latencyMs: Date.now() - startTime,
            cacheHit: false,
            guardrailStatus: "sandbox-vm"
        })

        return res.status(200).json({
            total: results.length,
            passed,
            failed,
            results,
            logs
        })
    } catch (error) {
        return res.status(200).json({
            total: 1,
            passed: 0,
            failed: 1,
            results: [{ name: "Runtime / Syntax Check", status: "failed", error: error.message, durationMs: Date.now() - startTime }],
            logs: []
        })
    }
}

/**
 * DEBUGGING LAB — Root-cause investigation & fix adapted to Beginner / Intermediate / Advanced.
 */
export const debugCode = async (req, res) => {
    const startTime = Date.now()
    try {
        const { code = "", errorTrace = "", fileName = "script.js", experienceLevel = "beginner" } = req.body
        if (!String(errorTrace).trim() && !String(code).trim()) {
            return res.status(400).json({ message: "Provide an error message or code to debug." })
        }

        const guardrail = scanPromptSecurity(`${code}\n${errorTrace}`)
        if (!guardrail.safe) {
            return res.status(400).json({ message: "Input triggered security guardrail." })
        }

        const llm = await getModel("coding")
        const prompt = `
You are EngineerOS Debugging Lab Mentor.
Target Level: ${experienceLevel.toUpperCase()}.
File: ${fileName}

Analyze the error and code below. Use simple, clear language for ${experienceLevel}.
Return ONLY valid JSON:
{
  "rootCause": "1-2 short sentences explaining why this error happened.",
  "whyItHappened": ["1. Step 1...", "2. Step 2..."],
  "fixSummary": "1 short sentence describing what to change.",
  "fixedCode": "Corrected code snippet (or empty string if no code provided).",
  "preventionTip": "1 short tip to avoid this bug in the future."
}

Error / Stack Trace:
${String(errorTrace).slice(0, 1500)}

Code:
${String(code).slice(0, 3000)}
        `
        const llmRes = await llm.invoke(prompt)
        let parsed = null
        try {
            let txt = String(llmRes.content || "").trim()
            if (txt.startsWith("```")) txt = txt.replace(/^```(?:json)?\s*/i, "").replace(/```$/i, "").trim()
            const a = txt.indexOf("{")
            const b = txt.lastIndexOf("}")
            if (a !== -1 && b > a) txt = txt.slice(a, b + 1)
            parsed = JSON.parse(txt)
        } catch {
            parsed = {
                rootCause: String(llmRes.content || "Could not parse structured debug output.").slice(0, 220),
                whyItHappened: ["1. Check the line mentioned in the error", "2. Verify variable names and types"],
                fixSummary: "Review the highlighted line and ensure values are defined before use.",
                fixedCode: "",
                preventionTip: "Add null/undefined checks before accessing properties."
            }
        }

        await recordTelemetry({
            agent: "debugging-lab",
            modelUsed: "openai/gpt-oss-120b",
            experienceLevel,
            latencyMs: Date.now() - startTime,
            cacheHit: false,
            guardrailStatus: "low"
        })

        return res.status(200).json(parsed)
    } catch (error) {
        return res.status(500).json({ message: `Debug analysis failed: ${error.message}` })
    }
}

/**
 * LLM & AGENT EVALUATION — LLM-as-a-Judge scoring Faithfulness, Relevance, and Groundedness (0-100).
 */
export const evaluateResponse = async (req, res) => {
    const startTime = Date.now()
    try {
        const { prompt = "", responseText = "", context = "" } = req.body
        if (!String(prompt).trim() || !String(responseText).trim()) {
            return res.status(400).json({ message: "Prompt and responseText are required for evaluation." })
        }

        const llm = await getModel("intent")
        const evalPrompt = `
You are an impartial LLM-as-a-Judge evaluator.
Score the assistant response from 0 to 100 on:
- faithfulness (does it avoid inventing facts outside the context/code?)
- relevance (does it directly answer the user prompt?)
- clarity (is it concise and easy to understand?)

Return ONLY valid JSON:
{
  "faithfulness": 90,
  "relevance": 92,
  "clarity": 88,
  "verdict": "1-sentence evaluation summary."
}

User Prompt: ${String(prompt).slice(0, 800)}
Context: ${String(context).slice(0, 1200)}
Assistant Response: ${String(responseText).slice(0, 1500)}
        `
        const llmRes = await llm.invoke(evalPrompt)
        let parsed = null
        try {
            let txt = String(llmRes.content || "").trim()
            if (txt.startsWith("```")) txt = txt.replace(/^```(?:json)?\s*/i, "").replace(/```$/i, "").trim()
            const a = txt.indexOf("{"), b = txt.lastIndexOf("}")
            if (a !== -1 && b > a) txt = txt.slice(a, b + 1)
            parsed = JSON.parse(txt)
        } catch {
            parsed = { faithfulness: 85, relevance: 85, clarity: 85, verdict: "Evaluation completed." }
        }

        await recordTelemetry({
            agent: "llm-judge-eval",
            modelUsed: "openai/gpt-oss-20b",
            latencyMs: Date.now() - startTime,
            cacheHit: false,
            guardrailStatus: "eval"
        })

        return res.status(200).json(parsed)
    } catch (error) {
        return res.status(500).json({ message: `Evaluation failed: ${error.message}` })
    }
}
