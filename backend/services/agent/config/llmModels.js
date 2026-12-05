import dotenv from "dotenv"
dotenv.config()
import { ChatGroq } from "@langchain/groq"
import { ChatGoogleGenerativeAI } from "@langchain/google-genai"

const createGroqModel = (modelName, temperature = 0.2, maxTokens = 6000) => {
    if (!process.env.GROQ_API_KEY) return null
    return new ChatGroq({
        apiKey: process.env.GROQ_API_KEY,
        model: modelName,
        temperature,
        maxTokens
    })
}

// Model Routing: Fast 20B for routing/intent, 120B flagship with generous output budget for multi-file coding
const groqFast = createGroqModel("openai/gpt-oss-20b", 0, 1024)
const groqPrimary = createGroqModel("openai/gpt-oss-120b", 0.2, 6500)
const groqCodingBackup = createGroqModel("qwen/qwen3.8-27b", 0.1, 6500)

let geminiModel = null
if (process.env.GOOGLE_API_KEY && process.env.GOOGLE_API_KEY.startsWith("AIza")) {
    try {
        geminiModel = new ChatGoogleGenerativeAI({
            apiKey: process.env.GOOGLE_API_KEY,
            model: "gemini-2.5-flash"
        })
    } catch (e) {
        console.warn("[LLM] Gemini init skipped:", e.message)
    }
}

export const getModel = async (agent) => {
    switch (agent) {
        case "router":
        case "intent":
            return groqFast || groqPrimary || geminiModel
        case "coding":
            return groqPrimary || groqCodingBackup || groqFast || geminiModel
        case "chat":
        case "search":
        case "pdf-rag":
        case "pdf":
        case "ppt":
        case "image":
            return groqPrimary || groqFast || geminiModel
        case "imageAnalyzer":
            return geminiModel || groqPrimary
        default:
            return groqPrimary || groqFast || geminiModel
    }
}
