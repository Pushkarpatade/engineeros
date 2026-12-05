import express from "express"
import { agent, explainSelection, getTelemetry } from "../controllers/agent.controller.js"
import multer from "../config/multer.js"

const router = express.Router()

router.post("/chat", multer.single("file"), agent)
router.post("/explain-selection", explainSelection)
router.get("/telemetry", getTelemetry)

export default router
