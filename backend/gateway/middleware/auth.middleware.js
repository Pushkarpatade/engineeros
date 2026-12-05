import redis from "../../shared/redis/redis.js"

const protect = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization
        const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null
        const sessionId = req.cookies?.session || bearerToken

        if (!sessionId) {
            return res.status(401).json({ message: "unauthorized" })
        }
        const session = await redis.get(`session-${sessionId}`)
        if (!session) {
            return res.status(401).json({ message: "session expired" })
        }
        req.user = JSON.parse(session)
        req.headers["x-user-id"] = String(req.user.userId || req.user._id)
        next()
    } catch (error) {
        return res.status(500).json({ message: `protect error ${error.message}` })
    }
}

export default protect
