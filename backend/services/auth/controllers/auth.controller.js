import crypto from "crypto"
import { getAuth } from "firebase-admin/auth"
import { app } from "../config/firebase.js"
import User from "../models/user.model.js"
import redis from "../../../shared/redis/redis.js"

const hashPassword = (password) => {
    const salt = crypto.randomBytes(16).toString("hex")
    const derived = crypto.scryptSync(password, salt, 64).toString("hex")
    return `${salt}:${derived}`
}

const verifyPassword = (password, storedHash) => {
    if (!storedHash || !storedHash.includes(":")) return false
    const [salt, originalHash] = storedHash.split(":")
    const derived = crypto.scryptSync(password, salt, 64)
    const originalBuf = Buffer.from(originalHash, "hex")
    if (derived.length !== originalBuf.length) return false
    return crypto.timingSafeEqual(derived, originalBuf)
}

const createSessionForUser = async (user, res) => {
    const sessionId = crypto.randomUUID()
    const sessionPayload = {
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
        experienceLevel: user.experienceLevel || "beginner",
        engineeringMode: user.engineeringMode || "guided",
        independenceScore: user.independenceScore ?? 15,
        diagnosticCompleted: user.diagnosticCompleted ?? false
    }

    await redis.set(`user-session-${user._id}`, sessionId, "EX", 7 * 24 * 60 * 60)
    await redis.set(`session-${sessionId}`, JSON.stringify(sessionPayload), "EX", 7 * 24 * 60 * 60)

    const isProd = process.env.NODE_ENV === "production"
    res.cookie("session", sessionId, {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? "none" : "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000
    })

    return {
        ...sessionPayload,
        sessionToken: sessionId
    }
}

export const login = async (req, res) => {
    try {
        if (!app) {
            return res.status(503).json({
                message: "Google Login is not configured on this server. Please use Guest Demo or Email login."
            })
        }
        const { token } = req.body
        const decoded = await getAuth(app).verifyIdToken(token)
        let user = await User.findOne({ firebaseUid: decoded.uid })

        if (!user) {
            user = await User.create({
                firebaseUid: decoded.uid,
                name: decoded.name,
                email: decoded.email,
                avatar: decoded.picture,
                authProvider: "google"
            })
        }

        const payload = await createSessionForUser(user, res)
        return res.status(200).json(payload)
    } catch (error) {
        return res.status(500).json({ message: `login error ${error.message}` })
    }
}

export const guestLogin = async (req, res) => {
    try {
        const { experienceLevel = "beginner", name } = req.body || {}
        const validLevels = ["beginner", "intermediate", "advanced"]
        const chosenLevel = validLevels.includes(experienceLevel) ? experienceLevel : "beginner"
        const defaultMode = chosenLevel === "beginner" ? "guided" : "collaborative"

        const guestTag = crypto.randomBytes(3).toString("hex")
        const user = await User.create({
            name: name?.trim() || `Engineer-${guestTag}`,
            email: `guest-${guestTag}@engineeros.local`,
            authProvider: "guest",
            experienceLevel: chosenLevel,
            engineeringMode: defaultMode,
            independenceScore: chosenLevel === "beginner" ? 15 : chosenLevel === "intermediate" ? 40 : 65,
            credits: 100,
            totalCredits: 100
        })

        const payload = await createSessionForUser(user, res)
        return res.status(200).json(payload)
    } catch (error) {
        return res.status(500).json({ message: `guest login error: ${error.message}` })
    }
}

export const registerEmail = async (req, res) => {
    try {
        const { name, email, password, experienceLevel = "beginner" } = req.body
        if (!email || !password || password.length < 6) {
            return res.status(400).json({ message: "Valid email and password (min 6 chars) are required." })
        }

        const normalizedEmail = email.toLowerCase().trim()
        const existing = await User.findOne({ email: normalizedEmail })
        if (existing) {
            return res.status(400).json({ message: "An account with this email already exists." })
        }

        const validLevels = ["beginner", "intermediate", "advanced"]
        const chosenLevel = validLevels.includes(experienceLevel) ? experienceLevel : "beginner"
        const defaultMode = chosenLevel === "beginner" ? "guided" : "collaborative"

        const user = await User.create({
            name: name?.trim() || normalizedEmail.split("@")[0],
            email: normalizedEmail,
            passwordHash: hashPassword(password),
            authProvider: "email",
            experienceLevel: chosenLevel,
            engineeringMode: defaultMode,
            independenceScore: chosenLevel === "beginner" ? 15 : chosenLevel === "intermediate" ? 40 : 65
        })

        const payload = await createSessionForUser(user, res)
        return res.status(201).json(payload)
    } catch (error) {
        return res.status(500).json({ message: `register error: ${error.message}` })
    }
}

export const loginEmail = async (req, res) => {
    try {
        const { email, password } = req.body
        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required." })
        }

        const user = await User.findOne({ email: email.toLowerCase().trim() })
        if (!user || !verifyPassword(password, user.passwordHash)) {
            return res.status(401).json({ message: "Invalid email or password." })
        }

        const payload = await createSessionForUser(user, res)
        return res.status(200).json(payload)
    } catch (error) {
        return res.status(500).json({ message: `login error: ${error.message}` })
    }
}

export const updatePreferences = async (req, res) => {
    try {
        const userId = req.headers["x-user-id"]
        if (!userId) return res.status(401).json({ message: "Unauthorized" })

        const { experienceLevel, engineeringMode } = req.body
        const user = await User.findById(userId)
        if (!user) return res.status(404).json({ message: "User not found" })

        if (["beginner", "intermediate", "advanced"].includes(experienceLevel)) {
            user.experienceLevel = experienceLevel
        }
        if (["guided", "collaborative", "challenge", "independent", "evaluation"].includes(engineeringMode)) {
            user.engineeringMode = engineeringMode
        }
        await user.save()

        const sessionId = await redis.get(`user-session-${user._id}`)
        if (sessionId) {
            const raw = await redis.get(`session-${sessionId}`)
            const sessionObj = raw ? JSON.parse(raw) : {}
            sessionObj.experienceLevel = user.experienceLevel
            sessionObj.engineeringMode = user.engineeringMode
            await redis.set(`session-${sessionId}`, JSON.stringify(sessionObj), "EX", 7 * 24 * 60 * 60)
        }

        return res.status(200).json({
            experienceLevel: user.experienceLevel,
            engineeringMode: user.engineeringMode,
            independenceScore: user.independenceScore
        })
    } catch (error) {
        return res.status(500).json({ message: `update preferences error: ${error.message}` })
    }
}

export const submitUnderstandingCheck = async (req, res) => {
    try {
        const userId = req.headers["x-user-id"]
        if (!userId) return res.status(401).json({ message: "Unauthorized" })

        const { conceptSlug = "general-engineering", isCorrect = false, engineeringMode = "guided" } = req.body
        const user = await User.findById(userId)
        if (!user) return res.status(404).json({ message: "User not found" })

        const existing = user.conceptMastery.get(conceptSlug) || {
            status: "introduced",
            score: 25,
            encounters: 1
        }

        let newStatus = existing.status
        let newScore = existing.score || 25

        if (isCorrect) {
            if (engineeringMode === "challenge" || engineeringMode === "independent" || engineeringMode === "evaluation") {
                newStatus = "demonstrated_independently"
                newScore = Math.min(100, Math.max(newScore, 95))
            } else if (existing.status === "understood" || existing.score >= 75) {
                newStatus = "demonstrated_independently"
                newScore = Math.min(100, newScore + 15)
            } else {
                newStatus = "understood"
                newScore = Math.max(newScore, 80)
            }
        } else {
            newStatus = "practicing"
            newScore = Math.max(20, Math.min(60, newScore))
        }

        user.conceptMastery.set(conceptSlug, {
            status: newStatus,
            score: newScore,
            encounters: (existing.encounters || 0) + 1,
            lastUpdated: new Date()
        })

        // Recalculate transparent Engineering Independence Score from evidence
        const entries = Array.from(user.conceptMastery.values())
        const understoodCount = entries.filter((e) => e.status === "understood" || e.status === "demonstrated_independently").length
        const independentCount = entries.filter((e) => e.status === "demonstrated_independently").length
        const baseByLevel = user.experienceLevel === "advanced" ? 45 : user.experienceLevel === "intermediate" ? 35 : 15
        const evidenceScore = Math.min(55, understoodCount * 8 + independentCount * 10)
        const computedScore = Math.min(100, baseByLevel + evidenceScore)
        user.independenceScore = isCorrect
            ? Math.max(user.independenceScore || 0, computedScore)
            : (user.independenceScore || baseByLevel)

        await user.save()

        const sessionId = await redis.get(`user-session-${user._id}`)
        if (sessionId) {
            const raw = await redis.get(`session-${sessionId}`)
            const sessionObj = raw ? JSON.parse(raw) : {}
            sessionObj.independenceScore = user.independenceScore
            sessionObj.conceptMastery = Object.fromEntries(user.conceptMastery)
            await redis.set(`session-${sessionId}`, JSON.stringify(sessionObj), "EX", 7 * 24 * 60 * 60)
        }

        return res.status(200).json({
            independenceScore: user.independenceScore,
            conceptSlug,
            conceptStatus: newStatus,
            conceptScore: newScore,
            conceptMastery: Object.fromEntries(user.conceptMastery)
        })
    } catch (error) {
        return res.status(500).json({ message: `understanding check error: ${error.message}` })
    }
}

export const logOut = async (req, res) => {
    try {
        const authHeader = req.headers.authorization
        const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null
        const sessionId = req.cookies?.session || bearerToken
        if (sessionId) {
            await redis.del(`session-${sessionId}`)
        }
        res.clearCookie("session")
        return res.status(200).json({ message: "logout successfully" })
    } catch (error) {
        return res.status(500).json({ message: `logout error ${error.message}` })
    }
}

export const updateUserPayment = async (req, res) => {
    try {
        const { plan, credits, userId } = req.body
        const user = await User.findById(userId)
        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }
        user.plan = plan
        user.credits += credits
        user.totalCredits += credits
        user.planExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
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

        return res.status(200).json({ success: true })
    } catch (error) {
        return res.status(500).json({ message: `update user payment error ${error.message}` })
    }
}

export const deductCredits = async (req, res) => {
    try {
        const { userId, agent } = req.body
        const COST = {
            chat: 1,
            search: 5,
            coding: 10,
            pdf: 10,
            ppt: 10,
            vision: 10
        }

        const user = await User.findById(userId)
        if (!user) {
            return res.status(400).json({ message: "user not found" })
        }

        const requiredCredits = COST[agent] || 1
        if (user.credits < requiredCredits) {
            return res.status(400).json({ message: "Not enough credits." })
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

        return res.status(200).json({ success: true, credits: user.credits })
    } catch (error) {
        return res.status(500).json({ message: `deduct credits error ${error.message}` })
    }
}
