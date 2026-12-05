import { AIMessage, HumanMessage, SystemMessage } from "@langchain/core/messages"
import { getModel } from "../config/llmModels.js"
import { getMemory } from "../config/memory.js"
import { deductCredits } from "../utils/deductCredits.js"
import { checkAgentLimit } from "../config/agentLimit.js"
import { scanPromptSecurity } from "../core/guardrails.js"

const LEVEL_TONE = {
    beginner: "Use simple, jargon-free language, short paragraphs, and 1 practical real-world analogy. Keep it concise—never write long textbook lectures.",
    intermediate: "Focus on practical implementation details, HTTP/API flow, error handling, state, and common engineering mistakes.",
    advanced: "Focus on system design trade-offs, concurrency, caching, latency, security architecture, and edge cases. Keep it tight and high-signal."
}

export const chatAgent = async (state) => {
    try {
        const guardrail = scanPromptSecurity(state.prompt)
        if (!guardrail.safe) {
            return {
                ...state,
                aiResponse: `🛡️ **Security Guardrail:** Request blocked (${guardrail.flags.map(f => f.label).join(", ")}).`
            }
        }

        await checkAgentLimit(state.userId, "chat")
        const llm = await getModel("chat")
        const history = await getMemory(state.conversationId)
        const experienceLevel = state.experienceLevel || "beginner"

        const searchContext = state.searchResults
            ? `\nWeb Search Results:\n${JSON.stringify(state.searchResults)}\nAnswer the user using the above search results.\n`
            : ""

        const systemPrompt = `
You are EngineerOS Learning & Engineering Assistant.
Active Experience Level: ${experienceLevel.toUpperCase()}.
Adaptation Rule: ${LEVEL_TONE[experienceLevel] || LEVEL_TONE.beginner}

Philosophy: Minimum explanation. Maximum understanding.
${searchContext}

Formatting:
- For greetings/short queries, answer naturally in 1-3 sentences.
- For technical topics, use clean Markdown with concise headings, short bullets, 1 real-world example if helpful, and fenced code blocks.
`
        const messages = [new SystemMessage(systemPrompt)]

        history.forEach((msg) => {
            if (msg.role === "user") messages.push(new HumanMessage(msg.content))
            if (msg.role === "assistant") messages.push(new AIMessage(msg.content))
        })

        messages.push(new HumanMessage(state.prompt))

        const response = await llm.invoke(messages)
        await deductCredits(state.userId, "chat")

        return {
            ...state,
            aiResponse: response.content
        }
    } catch (error) {
        console.log(error)
        return {
            ...state,
            aiResponse: error?.data?.message || "Failed to generate chat response"
        }
    }
}
