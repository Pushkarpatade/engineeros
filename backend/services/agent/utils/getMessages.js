import axios from "axios"
import Message from "../../chat/models/message.model.js"

export const getMessages = async (conversationId) => {
    try {
        if (process.env.UNIFIED_SERVER === "true") {
            return await Message.find({ conversationId }).lean()
        }
        const { data } = await axios.get(`${process.env.CHAT_SERVICE}/get-messages/${conversationId}`)
        return data
    } catch (error) {
        console.log(error)
        return []
    }
}
