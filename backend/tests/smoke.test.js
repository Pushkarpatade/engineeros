import test from "node:test"
import assert from "node:assert/strict"

const BASE = "http://localhost:8050"

test("EngineerOS Backend Health, Guest Auth, Chat & Coding Agent E2E", async () => {
    // 1. Health check (MongoDB + Upstash Redis + RAM)
    const healthRes = await fetch(`${BASE}/health`)
    assert.equal(healthRes.status, 200)
    const health = await healthRes.json()
    console.log("[Test] Health:", health)
    assert.equal(health.status, "healthy")
    assert.equal(health.database, "connected")
    assert.equal(health.redis, "connected")

    // 2. Guest login with Intermediate mode
    const guestRes = await fetch(`${BASE}/api/auth/guest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ experienceLevel: "intermediate" })
    })
    assert.equal(guestRes.status, 200)
    const guest = await guestRes.json()
    assert.ok(guest.sessionToken)
    assert.equal(guest.experienceLevel, "intermediate")
    const authHeaders = {
        "Authorization": `Bearer ${guest.sessionToken}`,
        "Content-Type": "application/json"
    }

    // 3. Verify /api/me
    const meRes = await fetch(`${BASE}/api/me`, { headers: authHeaders })
    assert.equal(meRes.status, 200)
    const me = await meRes.json()
    assert.equal(me.experienceLevel, "intermediate")

    // 4. Create conversation
    const convRes = await fetch(`${BASE}/api/chat/create-conversation`, { headers: authHeaders })
    assert.equal(convRes.status, 200)
    const conv = await convRes.json()
    assert.ok(conv._id)

    // 5. Invoke coding agent via /api/agent/chat (multipart formData)
    const formData = new FormData()
    formData.append("prompt", "Build a minimal digital clock card in HTML CSS and JS")
    formData.append("conversationId", conv._id)
    formData.append("agent", "coding")

    const agentRes = await fetch(`${BASE}/api/agent/chat`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${guest.sessionToken}` },
        body: formData
    })
    assert.equal(agentRes.status, 200)
    const agentData = await agentRes.json()
    console.log("[Test] Agent response:", agentData.answer, "Artifacts count:", agentData.artifacts?.length)
    assert.ok(agentData.artifacts?.length > 0, "Expected generated code artifact")
    assert.ok(agentData.artifacts[0].files?.length > 0, "Expected generated project files")
})
