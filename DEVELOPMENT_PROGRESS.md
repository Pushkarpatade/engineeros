# EngineerOS — Development Progress Tracker

**Active Phase:** Level 2 Complete (Agentic Coding + Engineering Transparency + AELA + Engineering X-Ray + Guardrails + Semantic Cache)  
**Target Stack:** Unified Node.js + Express + LangGraph + MongoDB Atlas + Upstash Redis + Groq (`openai/gpt-oss-120b` & `20b`) + React 19 + Vite + Monaco Editor  
**Cost Mode:** ₹0 Startup Mode (Render + Vercel ready)

---

## Completed Milestones

### Level 1 — Unified Base & Auth
- Imported `1.cortexAI` source cleanly into `d:\statup` (preserving original untouched).
- Unified 5 backend microservices into a single Render-ready Node.js server (`backend/server.js`) using ~128 MB RSS RAM.
- Configured MongoDB Atlas (`engineeros` isolated database), Upstash Redis (`rediss://` TLS), and Groq free-tier model routing (`openai/gpt-oss-20b` + `openai/gpt-oss-120b`).
- Implemented **1-Click Guest Demo**, **Email/Password Sign Up & Sign In**, optional Firebase Google Login, and cross-device `Authorization: Bearer` + Cookie auth.

### Level 2 — Core EngineerOS Intelligence ("Coding + Learning in One Screen")
- **Experience Modes (`Nav.jsx`, `auth.controller.js`, `coding.agent.js`, `chat.agent.js`):**
  - Live **Beginner / Intermediate / Advanced** switcher and **Guided / Collaborative / Challenge / Independent** mode selector influencing prompt generation, scaffolding (`// TODO` challenges), and explanation depth.
- **Engineering Transparency Layer & Decision Tracking (`LearningPanel.jsx`):**
  - 7-point transparency breakdown (*What Changed, Why, Where, How It Works, What Could Break, How to Verify, Key Concept*) + AI Decision & Trade-Offs.
- **Engineering X-Ray (`EngineeringXRay.jsx`, `aelaEngine.js`):**
  - Interactive node & data-flow graph generated deterministically using `acorn` AST parsing + HTML/CSS analysis.
  - Clicking any X-Ray node or Concept-Mapper card jumps directly to that file & line inside lazy-loaded Monaco Editor.
- **AELA Learning Memory & Independence Score:**
  - Interactive Understanding Check quizzes tied to generated code update per-concept mastery (`introduced` -> `practicing` -> `understood` -> `demonstrated_independently`) and recalculate the Engineering Independence Score in MongoDB + Redis.
- **Expanded AI Stack Integrations (`guardrails.js`, `semanticCache.js`):**
  - Deterministic Prompt Injection Guardrail + Static Code Security Scanner (`eval`, `innerHTML`, SQL interpolation, hardcoded secrets).
  - Upstash Redis Semantic Cache (0-token instant hits on repeated prompts) + Observability Telemetry (`GET /api/agent/telemetry`).

---

## Localhost Run Commands

- **Backend:** `cd d:\statup\backend && node server.js` (`http://localhost:8050`, health: `/health`)
- **Frontend:** `cd d:\statup\frontend && npm run dev` (`http://localhost:5173`)
- **Tests:** `cd d:\statup\backend && node --test tests/level2.test.js`

---

## Remaining Roadmap (Next Steps)

1. **Level 3 — Advanced Engineering Labs & Multi-File Workspace:**
   - Controlled local Execution / Terminal Runner, Git diffs & Human Approval modal, Debugging Lab, Testing Center, and Architecture Lab.
   - Multi-agent Orchestrator expansion (Research, Debugging, Testing, Security, Optimization specialist routing) + MCP tool integration.
   - Advanced RAG (Context Engineering for multi-file projects) + LLM-as-a-Judge / Trajectory Evaluation panel.
2. **Level 4 — Render + Vercel Deployment & Live Public Link:**
   - `render.yaml` & Vercel deployment setup, CORS verification, UptimeRobot keep-alive monitor, and full cross-device verification.
