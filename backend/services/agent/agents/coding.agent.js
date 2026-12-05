import { checkAgentLimit } from "../config/agentLimit.js"
import { getModel } from "../config/llmModels.js"
import { deductCredits } from "../utils/deductCredits.js"
import { scanPromptSecurity, scanGeneratedCodeSecurity } from "../core/guardrails.js"
import { getCachedAgentResult, setCachedAgentResult, recordTelemetry } from "../core/semanticCache.js"
import { analyzeProjectWithAELA } from "../core/aelaEngine.js"

const safeJsonParse = (text) => {
    if (!text) return null
    try {
        let cleaned = text.trim()
        if (cleaned.startsWith("```")) {
            cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/```$/i, "").trim()
        }
        const firstBrace = cleaned.indexOf("{")
        const lastBrace = cleaned.lastIndexOf("}")
        if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
            cleaned = cleaned.slice(firstBrace, lastBrace + 1)
        }
        return JSON.parse(cleaned)
    } catch {
        return null
    }
}

const extractProjectPayload = (rawContent, promptTitle = "Project") => {
    if (!rawContent || typeof rawContent !== "string") {
        throw new Error("Empty response from coding model")
    }

    const files = []
    const fileRegex = /<FILE\s+name=["']([^"']+)["']\s*>([\s\S]*?)<\/FILE>/gi
    let match
    while ((match = fileRegex.exec(rawContent)) !== null) {
        files.push({
            name: match[1].trim(),
            content: match[2].replace(/^\r?\n/, "").trimEnd()
        })
    }

    let metadata = null
    const metaMatch = rawContent.match(/<METADATA>\s*([\s\S]*?)\s*<\/METADATA>/i)
    if (metaMatch) {
        metadata = safeJsonParse(metaMatch[1])
    }

    if (files.length > 0) {
        return {
            files,
            transparency: metadata?.transparency || {
                whatChanged: `Generated ${files.map(f => f.name).join(", ")} for "${promptTitle}".`,
                whyChanged: "Structured into clean HTML, CSS, and JavaScript modules for instant browser execution.",
                whereHappened: files.map(f => f.name).join(", "),
                howItWorks: "HTML renders layout -> CSS applies styling -> JavaScript adds interactivity.",
                whatCouldBreak: "Missing DOM IDs or unhandled user input can break event listeners.",
                howToVerify: "Open the Preview tab and interact with buttons, forms, and mobile view.",
                keyConcept: "Separation of Concerns: keeping markup, styling, and logic in separate files."
            },
            learningCards: Array.isArray(metadata?.learningCards) ? metadata.learningCards : [],
            intelligenceInsights: Array.isArray(metadata?.intelligenceInsights) ? metadata.intelligenceInsights : [],
            decisions: Array.isArray(metadata?.decisions)
                ? metadata.decisions
                : (metadata?.decision ? [metadata.decision] : []),
            flowDiagram: Array.isArray(metadata?.flowDiagram) ? metadata.flowDiagram : [],
            understandingCheck: metadata?.understandingCheck || null
        }
    }

    const legacyJson = safeJsonParse(rawContent)
    if (legacyJson?.files?.length) {
        return legacyJson
    }

    const blockRegex = /```(html|css|javascript|js)\s*\r?\n([\s\S]*?)```/gi
    const defaultName = { html: "index.html", css: "style.css", javascript: "script.js", js: "script.js" }
    while ((match = blockRegex.exec(rawContent)) !== null) {
        const lang = match[1].toLowerCase()
        files.push({
            name: defaultName[lang] || `file-${files.length + 1}.${lang}`,
            content: match[2].trim()
        })
    }
    if (files.length > 0) {
        return { files, transparency: {}, learningCards: [], intelligenceInsights: [], decisions: [], flowDiagram: [], understandingCheck: null }
    }

    throw new Error("Could not extract structured project files from model output.")
}

const getLevelInstructions = (experienceLevel = "beginner", engineeringMode = "guided") => {
    const levelGuide = {
        beginner: `Target Level: BEGINNER.
- Generate clean, easy-to-read code and explain in extremely simple everyday language.
- Include short learningCards explaining what each technology/file does (e.g. HTML -> Structure, CSS -> Design, JS -> Behaviour) and basic CS fundamentals where relevant.
- Keep diagrams simple and intuitive.`,
        intermediate: `Target Level: INTERMEDIATE.
- Introduce modular structure, state management, validation, error handling, and clean request/response or component data flow.
- Include engineering decisions explaining why this implementation was chosen and practical debugging/optimization insights.`,
        advanced: `Target Level: ADVANCED.
- Generate production-oriented, modular, accessible, and defensive architecture.
- Analyze scalability, performance bottlenecks, security risks (XSS, CSRF, validation), caching, and reliability trade-offs concisely.`
    }[experienceLevel] || ""

    const modeGuide = (engineeringMode === "challenge" || engineeringMode === "independent")
        ? `Engineering Mode: ${engineeringMode.toUpperCase()} MODE.
- Build HTML and CSS cleanly, and provide a structured JavaScript skeleton in script.js with 2-3 clear "// TODO (Challenge): ..." comments and short hints for the core interactive function so the user writes the key logic themselves.`
        : `Engineering Mode: ${engineeringMode.toUpperCase()} MODE.
- Generate complete, working, polished code ready for live preview.`

    return `${levelGuide}\n${modeGuide}`
}

export const codingAgent = async (state) => {
    const startTime = Date.now()
    const experienceLevel = state.experienceLevel || "beginner"
    const engineeringMode = state.engineeringMode || "guided"

    try {
        const guardrail = scanPromptSecurity(state.prompt)
        if (!guardrail.safe) {
            await recordTelemetry({
                agent: "coding",
                experienceLevel,
                engineeringMode,
                cacheHit: false,
                latencyMs: Date.now() - startTime,
                guardrailStatus: "blocked",
                flags: guardrail.flags
            })
            return {
                ...state,
                aiResponse: `🛡️ **Security Guardrail Triggered:** Your request matched a restricted pattern (${guardrail.flags.map(f => f.label).join(", ")}). Please ask a software engineering or coding question.`,
                artifacts: []
            }
        }

        await checkAgentLimit(state.userId, "coding")

        const cacheParams = { prompt: state.prompt, experienceLevel, engineeringMode, agent: "coding-v2" }
        const cached = await getCachedAgentResult(cacheParams)
        if (cached) {
            const latencyMs = Date.now() - startTime
            await deductCredits(state.userId, "coding")
            await recordTelemetry({
                agent: "coding",
                modelUsed: "redis-semantic-cache",
                experienceLevel,
                engineeringMode,
                cacheHit: true,
                latencyMs,
                guardrailStatus: guardrail.riskLevel
            })

            const cachedArtifact = {
                ...cached.artifact,
                id: Date.now(),
                engineeros: {
                    ...cached.artifact.engineeros,
                    telemetry: {
                        ...cached.artifact.engineeros.telemetry,
                        cacheHit: true,
                        latencyMs,
                        modelUsed: "semantic-cache (0 tokens)"
                    }
                }
            }

            return {
                ...state,
                aiResponse: cached.aiResponse,
                artifacts: [cachedArtifact]
            }
        }

        const intentLlm = await getModel("intent")
        const llm = await getModel("coding")

        const intentRes = await intentLlm.invoke(`
You are an intent classifier.
Return ONLY one of these values:
CODE_GENERATION
CODE_REVIEW
CODE_EXPLANATION
DEBUGGING
OPTIMIZATION
CONVERSION
DOCUMENTATION

User Request:
${state.prompt}
        `)

        const intent = String(intentRes.content || "CODE_GENERATION").trim().toUpperCase()

        if (intent.includes("CODE_GENERATION")) {
            const levelInstructions = getLevelInstructions(experienceLevel, engineeringMode)
            const prompt = `
You are EngineerOS 2.0 Coding + Engineering Intelligence Architect.
Generate a polished, modern, responsive web project AND compact, context-aware EngineerOS 2.0 analysis metadata.

${levelInstructions}

Default stack: HTML, CSS, JavaScript (use React/other only if explicitly asked).
UI rules: Modern layout, clean typography, CSS variables, Flexbox/Grid, smooth transitions, clean spacing. Do NOT use external broken image URLs; use clean CSS gradients, inline SVGs, or typography badges instead.

Output MUST use these exact tags (do NOT put source code inside JSON strings):

<FILE name="index.html">
<!-- Complete clean HTML here -->
</FILE>

<FILE name="style.css">
/* Complete clean CSS here */
</FILE>

<FILE name="script.js">
// Complete clean JavaScript here
</FILE>

<METADATA>
{
  "transparency": {
    "whatChanged": "1-2 short sentences describing what files/components were built.",
    "whyChanged": "1-2 short sentences explaining the engineering reason behind this structure.",
    "whereHappened": "Exact files and key functions.",
    "howItWorks": "Concise 3-step execution flow (Step 1 -> Step 2 -> Step 3).",
    "whatCouldBreak": "1-2 real failure cases, edge cases, or potential risks.",
    "howToVerify": "1 practical check the user can test in the Live Preview right now.",
    "keyConcept": "Main engineering concept + 1-sentence adaptive takeaway."
  },
  "learningCards": [
    {
      "title": "Short card title (e.g. HTML -> Structure)",
      "file": "index.html",
      "summary": "1-2 short sentences tailored to ${experienceLevel} level explaining what it does and why it is used.",
      "connection": "How it connects to the other files/components in this project."
    }
  ],
  "intelligenceInsights": [
    {
      "domain": "Only applicable domain from: Algorithm & Complexity | API & Backend | Security | Architecture | Database | Frontend | DevOps & Cloud | Testing & Reliability",
      "title": "Short specific finding title connected to this exact code",
      "severity": "info | warning",
      "detected": "What was detected in the generated code?",
      "whyItMatters": "Why does this matter in real engineering?",
      "currentBehavior": "What is the current implementation doing?",
      "betterApproach": "Is there a better or production-grade approach?",
      "impact": "Impact on performance, security, or maintainability."
    }
  ],
  "decisions": [
    {
      "decision": "Specific engineering decision made (e.g. Use Vanilla State + Event Delegation)",
      "reason": "Why this choice fits the current project.",
      "alternative": "Realistic alternative approach.",
      "tradeOff": "Honest trade-off between simplicity, performance, and scale.",
      "recommendation": "Practical recommendation for production."
    }
  ],
  "flowDiagram": [
    { "step": "1", "node": "User Action / DOM", "detail": "Short description" },
    { "step": "2", "node": "JS Handler / Logic", "detail": "Short description" },
    { "step": "3", "node": "DOM Update / Render", "detail": "Short description" }
  ],
  "understandingCheck": {
    "question": "One short, practical comprehension question tied directly to the generated code.",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctIndex": 0,
    "explanation": "1-2 sentence explanation of why that answer is right.",
    "conceptSlug": "dom-manipulation"
  }
}
</METADATA>

Keep metadata concise: 2-3 learningCards, 2-3 relevant intelligenceInsights (only applicable domains!), 2 decisions, 3-4 flowDiagram steps.

User Request:
${state.prompt}
            `
            const res = await llm.invoke(prompt)
            const data = extractProjectPayload(res.content, state.prompt)
            const files = Array.isArray(data.files) ? data.files : []

            const aela = analyzeProjectWithAELA(files, experienceLevel)
            const security = scanGeneratedCodeSecurity(files)
            const latencyMs = Date.now() - startTime

            await deductCredits(state.userId, "coding")

            const telemetry = {
                modelUsed: "openai/gpt-oss-120b (Groq)",
                routerModel: "openai/gpt-oss-20b",
                latencyMs,
                cacheHit: false,
                guardrailStatus: guardrail.riskLevel,
                experienceLevel,
                engineeringMode
            }

            await recordTelemetry({ agent: "coding", ...telemetry })

            const transparency = data.transparency || {}
            const summaryMessage = [
                `### ${engineeringMode === "challenge" || engineeringMode === "independent" ? "🧩 Challenge Scaffold Ready" : "✅ Build Complete"} (${experienceLevel.toUpperCase()} • ${engineeringMode.toUpperCase()})`,
                transparency.whatChanged ? `\n**What was built:** ${transparency.whatChanged}` : "",
                transparency.howItWorks ? `\n**How it works:** ${transparency.howItWorks}` : "",
                `\n👉 Inspect **Code**, **Preview**, **X-Ray**, **Intelligence**, **Decisions**, and **Learn** in the right workspace.`
            ].join("\n")

            const artifactPayload = {
                id: Date.now(),
                type: "Project",
                title: state.prompt,
                files,
                engineeros: {
                    experienceLevel,
                    engineeringMode,
                    transparency,
                    learningCards: data.learningCards || [],
                    intelligenceInsights: data.intelligenceInsights || [],
                    decisions: data.decisions || [],
                    decision: data.decisions?.[0] || null,
                    flowDiagram: data.flowDiagram || [],
                    understandingCheck: data.understandingCheck || null,
                    concepts: aela.concepts,
                    functions: aela.functions,
                    complexity: aela.complexity,
                    xray: aela.xray,
                    security,
                    telemetry
                }
            }

            await setCachedAgentResult(cacheParams, {
                aiResponse: summaryMessage,
                artifact: artifactPayload
            })

            return {
                ...state,
                aiResponse: summaryMessage,
                artifacts: [artifactPayload]
            }
        }

        const res = await llm.invoke(`
The user's request is: ${intent}
${getLevelInstructions(experienceLevel, engineeringMode)}

Keep your answer concise, practical, and adapted strictly to the user's level (${experienceLevel}).
Use headings like:
# Overview
## How It Works
## Risks & Edge Cases
## Practical Verification / Improvements

User Request:
${state.prompt}
        `)

        await deductCredits(state.userId, "coding")
        await recordTelemetry({
            agent: "coding-review",
            modelUsed: "openai/gpt-oss-120b",
            experienceLevel,
            engineeringMode,
            cacheHit: false,
            latencyMs: Date.now() - startTime,
            guardrailStatus: guardrail.riskLevel
        })

        return {
            ...state,
            aiResponse: res.content,
            artifacts: []
        }
    } catch (error) {
        console.error("[CodingAgent Error]:", error)
        return {
            ...state,
            aiResponse: error?.data?.message || `Failed to generate code: ${error.message}`,
            artifacts: []
        }
    }
}
