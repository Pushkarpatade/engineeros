import express from "express"
import { agent, debugCode, evaluateResponse, explainSelection, getTelemetry, runCodeTests } from "../controllers/agent.controller.js"
import multer from "../config/multer.js"

const router = express.Router()

router.post("/chat", multer.single("file"), agent)
router.post("/explain-selection", explainSelection)
router.post("/run-tests", runCodeTests)
router.post("/debug", debugCode)
router.post("/evaluate", evaluateResponse)
router.get("/telemetry", getTelemetry)

export default router
