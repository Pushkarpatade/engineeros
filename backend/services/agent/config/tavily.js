import { TavilySearch } from "@langchain/tavily"

let tavilyInstance = null

export const getSearchTool = () => {
    if (!process.env.TAVILY_API_KEY) {
        return null
    }
    if (!tavilyInstance) {
        tavilyInstance = new TavilySearch({
            maxResults: 5,
            topic: "general",
            includeImages: true
        })
    }
    return tavilyInstance
}

export const searchTool = {
    invoke: async (args) => {
        const tool = getSearchTool()
        if (!tool) {
            return {
                results: [{ title: "Web Search Not Configured", content: "TAVILY_API_KEY is optional and currently unset. Using AI reasoning instead." }],
                images: []
            }
        }
        return tool.invoke(args)
    }
}
