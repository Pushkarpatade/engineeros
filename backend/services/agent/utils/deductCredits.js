import axios from "axios"
import User from "../../auth/models/user.model.js"
import redis from "../../../shared/redis/redis.js"

const COST = {
    chat: 1,
    search: 5,
    coding: 10,
    pdf: 10,
    ppt: 10,
    vision: 10
}

export const deductCredits = async (userId, agent) => {
    try {
        if (process.env.UNIFIED_SERVER === "true") {
            const user = await User.findById(userId)
            if (!user) return null
            const requiredCredits = COST[agent] || 1
            if (user.credits < requiredCredits) {
                const err = new Error("Not enough credits.")
                err.status = 400
                err.data = { message: "Not enough credits." }
                throw err
            }
            user.credits -= requiredCredits
            await user.save()

            const sessionId = await redis.get(`user-session-${user._id}`)
            if (sessionId) {
                await redis.set(`session-${sessionId}`, JSON.stringify({
                    userId: user._id,
                    _id: user._id,
                    name: user.name,
                    email: user.email,
                    avatar: user.avatar,
                    authProvider: user.authProvider,
                    plan: user.plan,
                    credits: user.credits,
                    totalCredits: user.totalCredits,
                    planExpiresAt: user.planExpiresAt,
                    experienceLevel: user.experienceLevel,
                    engineeringMode: user.engineeringMode,
                    independenceScore: user.independenceScore
                }), "EX", 7 * 24 * 60 * 60)
            }
            return { success: true, credits: user.credits }
        }

        const { data } = await axios.post(`${process.env.AUTH_SERVICE}/deduct-credits`, { userId, agent })
        return data
    } catch (error) {
        console.log(error)
        return null
    }
}
