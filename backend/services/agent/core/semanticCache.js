import crypto from "crypto"
import redis from "../../../shared/redis/redis.js"

const normalizePrompt = (prompt = "") => {
    return String(prompt).trim().toLowerCase().replace(/\s+/g, " ")
}

const buildCacheKey = ({ prompt, experienceLevel, engineeringMode, agent }) => {
    const signature = `${agent || "coding"}|${experienceLevel || "beginner"}|${engineeringMode || "guided"}|${normalizePrompt(prompt)}`
    const hash = crypto.createHash("sha256").update(signature).digest("hex").slice(0, 24)
    return `engineeros:cache:v1:${hash}`
}

export const getCachedAgentResult = async (params) => {
    try {
        const key = buildCacheKey(params)
        const cached = await redis.get(key)
        if (!cached) return null
        return JSON.parse(cached)
    } catch (error) {
        console.warn("[SemanticCache] Read skipped:", error.message)
        return null
    }
}

export const setCachedAgentResult = async (params, payload, ttlSeconds = 3600) => {
    try {
        const key = buildCacheKey(params)
        await redis.set(key, JSON.stringify(payload), "EX", ttlSeconds)
    } catch (error) {
        console.warn("[SemanticCache] Write skipped:", error.message)
    }
}

export const recordTelemetry = async (metric) => {
    try {
        const entry = JSON.stringify({
            ...metric,
            timestamp: new Date().toISOString()
        })
        await redis.lpush("engineeros:telemetry:events", entry)
        await redis.ltrim("engineeros:telemetry:events", 0, 49)
    } catch (error) {
        console.warn("[Telemetry] Record skipped:", error.message)
    }
}

export const getTelemetrySnapshot = async () => {
    try {
        const rawEvents = await redis.lrange("engineeros:telemetry:events", 0, 19)
        const events = rawEvents.map((e) => JSON.parse(e))
        const total = events.length
        const cacheHits = events.filter((e) => e.cacheHit).length
        const avgLatencyMs = total > 0
            ? Math.round(events.reduce((acc, e) => acc + (e.latencyMs || 0), 0) / total)
            : 0
        return {
            recentCount: total,
            cacheHitRate: total > 0 ? Math.round((cacheHits / total) * 100) : 0,
            avgLatencyMs,
            events
        }
    } catch {
        return { recentCount: 0, cacheHitRate: 0, avgLatencyMs: 0, events: [] }
    }
}
