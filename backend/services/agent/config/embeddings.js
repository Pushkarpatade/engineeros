import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai"
import dotenv from "dotenv"
dotenv.config()

let embeddingsInstance = null

export const getEmbeddings = () => {
    if (!process.env.GOOGLE_API_KEY || !process.env.GOOGLE_API_KEY.startsWith("AIza")) {
        return null
    }
    if (!embeddingsInstance) {
        embeddingsInstance = new GoogleGenerativeAIEmbeddings({
            apiKey: process.env.GOOGLE_API_KEY,
            model: "gemini-embedding-001"
        })
    }
    return embeddingsInstance
}

export const embeddings = getEmbeddings()
