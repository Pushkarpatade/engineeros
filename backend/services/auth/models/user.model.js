import mongoose from "mongoose"

const userSchema = new mongoose.Schema({
    firebaseUid: {
        type: String,
        unique: true,
        sparse: true
    },
    name: String,
    email: {
        type: String,
        unique: true,
        sparse: true,
        lowercase: true,
        trim: true
    },
    passwordHash: String,
    authProvider: {
        type: String,
        enum: ["guest", "email", "google"],
        default: "email"
    },
    avatar: String,
    plan: {
        type: String,
        default: "free"
    },
    credits: {
        type: Number,
        default: 100
    },
    totalCredits: {
        type: Number,
        default: 100
    },
    planExpiresAt: Date,
    // EngineerOS Adaptive Profile
    experienceLevel: {
        type: String,
        enum: ["beginner", "intermediate", "advanced"],
        default: "beginner"
    },
    engineeringMode: {
        type: String,
        enum: ["guided", "collaborative", "challenge", "independent", "evaluation"],
        default: "guided"
    },
    independenceScore: {
        type: Number,
        default: 15
    },
    diagnosticCompleted: {
        type: Boolean,
        default: false
    },
    conceptMastery: {
        type: Map,
        of: new mongoose.Schema({
            status: {
                type: String,
                enum: ["not_introduced", "introduced", "practicing", "understood", "demonstrated_independently"],
                default: "introduced"
            },
            score: { type: Number, default: 25 },
            encounters: { type: Number, default: 1 },
            lastUpdated: { type: Date, default: Date.now }
        }, { _id: false }),
        default: {}
    }
}, {
    timestamps: true
})

const User = mongoose.model("User", userSchema)
export default User
