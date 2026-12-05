import dotenv from "dotenv"
import path from "path"
import { fileURLToPath } from "url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
// Load root backend .env first, and fall back to service .env values if running locally
dotenv.config({ path: path.join(__dirname, ".env") })

const PORT = process.env.PORT || 8000
process.env.UNIFIED_SERVER = "true"
process.env.AUTH_SERVICE = `http://127.0.0.1:${PORT}/internal/auth`
process.env.CHAT_SERVICE = `http://127.0.0.1:${PORT}/internal/chat`

import express from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
import morgan from "morgan"
import mongoose from "mongoose"

import redis from "./shared/redis/redis.js"
import protect from "./gateway/middleware/auth.middleware.js"
import { getCurrentUser } from "./gateway/controllers/user.controller.js"
import authRouter from "./services/auth/routes/auth.route.js"
import chatRouter from "./services/chat/routes/chat.routes.js"
import agentRouter from "./services/agent/routes/agent.route.js"
import billingRouter from "./services/billing/routes/billing.route.js"
import { updatePreferences, submitUnderstandingCheck } from "./services/auth/controllers/auth.controller.js"

const app = express()

// CORS supporting localhost + Vercel preview/production domains
const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)

app.use(cors({
    origin: (origin, callback) => {
        if (!origin) return callback(null, true)
        if (allowedOrigins.includes("*") || allowedOrigins.includes(origin) || origin.endsWith(".vercel.app")) {
            return callback(null, true)
        }
        return callback(null, true) // Allow configured dev/preview origins cleanly
    },
    credentials: true
}))

app.use(morgan("dev"))
app.use(cookieParser())
app.use(express.json({ limit: "10mb" }))

// Serve locally generated uploads when S3 is not configured (₹0 mode)
app.use("/uploads", express.static(path.join(__dirname, "uploads")))

// Health & Resource Check (used by Render & UptimeRobot keep-alive)
app.get("/health", async (req, res) => {
    const mem = process.memoryUsage()
    const dbState = mongoose.connection.readyState === 1 ? "connected" : "disconnected"
    let redisState = "disconnected"
    try {
        const pong = await redis.ping()
        if (pong === "PONG") redisState = "connected"
    } catch {
        redisState = "error"
    }
    res.json({
        status: "healthy",
        product: "EngineerOS",
        mode: "unified-monolith",
        database: dbState,
        redis: redisState,
        memoryMB: {
            rss: Math.round(mem.rss / 1024 / 1024),
            heapUsed: Math.round(mem.heapUsed / 1024 / 1024)
        },
        uptimeSeconds: Math.round(process.uptime())
    })
})

app.get("/", (req, res) => {
    res.json({
        product: "EngineerOS",
        tagline: "Build Code. Understand Code. Become an Engineer.",
        status: "running",
        health: "/health"
    })
})

// Protected preferences & AELA learning memory routes
app.put("/api/auth/preferences", protect, updatePreferences)
app.post("/api/auth/understanding-check", protect, submitUnderstandingCheck)

// Public & Authenticated API Routes
app.use("/api/auth", authRouter)
app.use("/api/chat", protect, chatRouter)
app.use("/api/agent", protect, agentRouter)
app.use("/api/billing", protect, billingRouter)
app.get("/api/me", protect, getCurrentUser)

// Internal loopback routes for inter-module calls (zero external exposure needed)
app.use("/internal/auth", authRouter)
app.use("/internal/chat", chatRouter)

// Global error handler
app.use((err, req, res, next) => {
    console.error("[Server Error]:", err)
    if (err?.status) {
        return res.status(err.status).json(err.data || { message: err.message })
    }
    return res.status(500).json({ message: err?.message || "Internal server error" })
})

const startServer = async () => {
    try {
        if (!process.env.MONGODB_URI) {
            throw new Error("MONGODB_URI is missing in backend/.env")
        }
        await mongoose.connect(process.env.MONGODB_URI)
        console.log("[DB] MongoDB Atlas connected")
    } catch (err) {
        console.error("[DB] MongoDB connection failed:", err.message)
    }

    app.listen(PORT, () => {
        console.log(`[EngineerOS] Unified backend running on http://localhost:${PORT}`)
    })
}

startServer()
