import Redis from "ioredis"
import dotenv from "dotenv"
dotenv.config()

const redisUrl = process.env.REDIS_URL || "redis://127.0.0.1:6379"
const isTls = redisUrl.startsWith("rediss://")

const redis = new Redis(redisUrl, {
    ...(isTls ? { tls: { rejectUnauthorized: false } } : {}),
    maxRetriesPerRequest: 3,
    retryStrategy(times) {
        if (times > 5) return null
        return Math.min(times * 200, 2000)
    }
})

redis.on("connect", () => {
    console.log("redis connected")
})

redis.on("error", (err) => {
    console.error("redis connection error:", err.message)
})

export default redis
