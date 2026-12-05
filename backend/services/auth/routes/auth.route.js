import express from "express"
import {
    deductCredits,
    guestLogin,
    login,
    loginEmail,
    logOut,
    registerEmail,
    updatePreferences,
    updateUserPayment
} from "../controllers/auth.controller.js"

const router = express.Router()

router.post("/login", login)
router.post("/guest", guestLogin)
router.post("/register", registerEmail)
router.post("/login-email", loginEmail)
router.put("/preferences", updatePreferences)
router.get("/logout", logOut)
router.post("/update-plan", updateUserPayment)
router.post("/deduct-credits", deductCredits)

export default router
