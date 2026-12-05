import * as acorn from "acorn"

/**
 * Deterministic AELA Analyzer:
 * Parses generated HTML/CSS/JS using Acorn AST + regex structural analysis
 * to extract exact line mappings, Big-O loop depth, and Engineering X-Ray graphs.
 */

const parseJsAst = (code) => {
    try {
        return acorn.parse(code, { ecmaVersion: "latest", sourceType: "module", locations: true })
    } catch {
        try {
            return acorn.parse(code, { ecmaVersion: "latest", sourceType: "script", locations: true })
        } catch {
            return null
        }
    }
}

const walkAst = (node, visitor, depth = 0) => {
    if (!node || typeof node !== "object") return
    visitor(node, depth)
    const isLoop = ["ForStatement", "ForInStatement", "ForOfStatement", "WhileStatement", "DoWhileStatement"].includes(node.type)
    const nextDepth = isLoop ? depth + 1 : depth

    for (const key of Object.keys(node)) {
        if (key === "loc" || key === "start" || key === "end") continue
        const child = node[key]
        if (Array.isArray(child)) {
            for (const item of child) {
                if (item && typeof item.type === "string") walkAst(item, visitor, nextDepth)
            }
        } else if (child && typeof child.type === "string") {
            walkAst(child, visitor, nextDepth)
        }
    }
}

const CONCEPT_ADAPTATIONS = {
    "dom-manipulation": {
        name: "DOM Selection & Updates",
        category: "frontend",
        beginner: "JavaScript finds HTML elements by their ID or class and updates what you see on screen live.",
        intermediate: "Direct DOM queries (`getElementById`, `querySelector`) bind JS behavior to rendered elements; minimizing reflows improves UI smoothness.",
        advanced: "Direct imperative DOM mutations skip virtual-DOM diffing; batching writes or debouncing prevents layout thrashing under high-frequency updates."
    },
    "event-handling": {
        name: "Event-Driven Programming",
        category: "core",
        beginner: "Your app waits quietly until the user clicks a button or types, then runs a specific response function.",
        intermediate: "Event listeners attach non-blocking callbacks to user or browser events via the event loop.",
        advanced: "Event delegation and proper listener cleanup prevent memory leaks and reduce listener overhead in dynamic component trees."
    },
    "timers-async": {
        name: "Timers & Asynchronous Execution",
        category: "core",
        beginner: "Timers (`setInterval` / `setTimeout`) or `async/await` let your app schedule work or wait for data without freezing the page.",
        intermediate: "Asynchronous callbacks and Promises offload waiting to browser/runtime APIs while keeping the main JS thread responsive.",
        advanced: "Long-running intervals or unawaited async chains can cause drift, race conditions, or stale closures if lifecycle cleanup is omitted."
    },
    "api-fetch": {
        name: "API Communication (Fetch / HTTP)",
        category: "backend",
        beginner: "Your frontend sends a request over HTTP to fetch or save data, just like ordering from a menu.",
        intermediate: "`fetch()` issues asynchronous HTTP requests, requiring explicit `response.ok` checks, status handling, and JSON parsing.",
        advanced: "Production HTTP clients must handle timeouts, retries with backoff, idempotency on mutations, and abort controllers for cancelled renders."
    },
    "state-persistence": {
        name: "Client State & Local Persistence",
        category: "architecture",
        beginner: "Saving data in variables or `localStorage` keeps your app's information remembered even if the user interacts again.",
        intermediate: "Separating state updates from UI rendering makes behavior predictable and serializable via `localStorage`.",
        advanced: "Client storage (`localStorage`) is synchronous and unencrypted; avoid storing sensitive tokens and validate parsed JSON schemas."
    },
    "error-handling": {
        name: "Defensive Error Handling",
        category: "reliability",
        beginner: "`try / catch` blocks catch unexpected errors safely so your whole app doesn't crash.",
        intermediate: "Structured error boundaries isolate failures, surface actionable messages, and keep state consistent.",
        advanced: "Fail-closed error handling avoids silent state corruption and avoids leaking stack traces or internal details to clients."
    },
    "responsive-layout": {
        name: "Responsive Flexbox / Grid & CSS Variables",
        category: "ui",
        beginner: "CSS Flexbox/Grid arranges boxes neatly, and CSS variables let you reuse colors and spacing across the whole app.",
        intermediate: "Design tokens via `:root` custom properties combined with Grid/Flexbox and `@media` queries adapt layouts across viewports.",
        advanced: "Tokenized CSS architecture decouples theme state from layout structure, reducing stylesheet specificity conflicts and bundle size."
    }
}

const getAdaptiveSummary = (slug, level = "beginner") => {
    const entry = CONCEPT_ADAPTATIONS[slug]
    if (!entry) return ""
    return entry[level] || entry.beginner
}

export const analyzeProjectWithAELA = (files = [], experienceLevel = "beginner") => {
    const concepts = []
    const functions = []
    const domIds = []
    let maxLoopDepth = 0
    let loopCount = 0
    let hasRecursion = false
    let hasAsync = false
    let hasFetch = false
    let hasStorage = false
    let hasTryCatch = false

    const seenSlugs = new Set()
    const addConcept = (slug, file, startLine, endLine, snippet) => {
        const key = `${slug}:${file}`
        if (seenSlugs.has(key)) return
        seenSlugs.add(key)
        const meta = CONCEPT_ADAPTATIONS[slug]
        if (!meta) return
        concepts.push({
            slug,
            name: meta.name,
            category: meta.category,
            file,
            startLine: startLine || 1,
            endLine: endLine || startLine || 1,
            snippet: (snippet || "").trim().slice(0, 140),
            explanation: getAdaptiveSummary(slug, experienceLevel)
        })
    }

    for (const file of files) {
        const name = file.name || "unknown"
        const content = String(file.content || "")
        const lines = content.split(/\r?\n/)

        // 1. HTML Structural Extraction
        if (name.endsWith(".html")) {
            const idMatches = [...content.matchAll(/id=["']([a-zA-Z0-9_-]+)["']/g)]
            idMatches.forEach((m) => domIds.push(m[1]))
        }

        // 2. CSS Structural Extraction
        if (name.endsWith(".css")) {
            const varLine = lines.findIndex((l) => l.includes(":root") || l.includes("--"))
            const flexLine = lines.findIndex((l) => /display:\s*(flex|grid)/i.test(l))
            if (varLine !== -1 || flexLine !== -1) {
                const targetLine = (flexLine !== -1 ? flexLine : varLine) + 1
                addConcept("responsive-layout", name, targetLine, targetLine + 3, lines[targetLine - 1])
            }
        }

        // 3. JavaScript Deterministic AST Analysis
        if (name.endsWith(".js") || name.endsWith(".jsx")) {
            const ast = parseJsAst(content)
            if (ast) {
                walkAst(ast, (node, loopDepth) => {
                    if (loopDepth > maxLoopDepth) maxLoopDepth = loopDepth

                    if (["ForStatement", "ForInStatement", "ForOfStatement", "WhileStatement", "DoWhileStatement"].includes(node.type)) {
                        loopCount += 1
                        if (loopDepth + 1 > maxLoopDepth) maxLoopDepth = loopDepth + 1
                    }

                    if (node.type === "FunctionDeclaration" && node.id?.name) {
                        functions.push({
                            name: node.id.name,
                            file: name,
                            line: node.loc?.start?.line || 1,
                            async: Boolean(node.async)
                        })
                        if (node.async) hasAsync = true
                    }

                    if (node.type === "VariableDeclarator" && node.id?.name &&
                        (node.init?.type === "ArrowFunctionExpression" || node.init?.type === "FunctionExpression")) {
                        functions.push({
                            name: node.id.name,
                            file: name,
                            line: node.loc?.start?.line || 1,
                            async: Boolean(node.init.async)
                        })
                        if (node.init.async) hasAsync = true
                    }

                    if (node.type === "TryStatement") {
                        hasTryCatch = true
                        const line = node.loc?.start?.line || 1
                        addConcept("error-handling", name, line, node.loc?.end?.line || line, lines[line - 1])
                    }

                    if (node.type === "CallExpression") {
                        const callee = node.callee
                        const line = node.loc?.start?.line || 1

                        if (callee?.type === "Identifier" && (callee.name === "setInterval" || callee.name === "setTimeout")) {
                            hasAsync = true
                            addConcept("timers-async", name, line, line, lines[line - 1])
                        }
                        if (callee?.type === "Identifier" && callee.name === "fetch") {
                            hasFetch = true
                            hasAsync = true
                            addConcept("api-fetch", name, line, line, lines[line - 1])
                        }
                        if (callee?.type === "MemberExpression" && callee.property?.name) {
                            const prop = callee.property.name
                            if (["getElementById", "querySelector", "querySelectorAll", "createElement"].includes(prop)) {
                                addConcept("dom-manipulation", name, line, line, lines[line - 1])
                            }
                            if (prop === "addEventListener") {
                                addConcept("event-handling", name, line, line, lines[line - 1])
                            }
                            if (["getItem", "setItem"].includes(prop)) {
                                hasStorage = true
                                addConcept("state-persistence", name, line, line, lines[line - 1])
                            }
                            if (["map", "filter", "forEach", "reduce"].includes(prop)) {
                                loopCount += 1
                                if (maxLoopDepth < 1) maxLoopDepth = 1
                            }
                        }
                    }

                    // Simple direct recursion check
                    if (node.type === "FunctionDeclaration" && node.id?.name) {
                        const fnName = node.id.name
                        const bodySlice = content.slice(node.body.start, node.body.end)
                        if (new RegExp(`\\b${fnName}\\s*\\(`).test(bodySlice)) {
                            hasRecursion = true
                        }
                    }
                })
            }
        }
    }

    // Build Deterministic Complexity Estimate
    let timeComplexity = "O(1)"
    let complexityReason = "No loops or iterative scans detected in main execution path."
    if (hasRecursion && maxLoopDepth === 0) {
        timeComplexity = "O(N) (recursive)"
        complexityReason = "Detected self-calling recursive function."
    } else if (maxLoopDepth === 1) {
        timeComplexity = "O(N)"
        complexityReason = `Detected ${loopCount} single-level loop/iteration construct(s).`
    } else if (maxLoopDepth === 2) {
        timeComplexity = "O(N²)"
        complexityReason = "Detected nested loop depth of 2."
    } else if (maxLoopDepth >= 3) {
        timeComplexity = `O(N^${maxLoopDepth})`
        complexityReason = `Detected nested loop depth of ${maxLoopDepth}.`
    }

    const spaceComplexity = hasStorage || functions.length > 3 ? "O(N) / O(1) bounded" : "O(1)"

    // Build Engineering X-Ray Node Graph
    const htmlFile = files.find((f) => f.name.endsWith(".html"))
    const cssFile = files.find((f) => f.name.endsWith(".css"))
    const jsFile = files.find((f) => f.name.endsWith(".js") || f.name.endsWith(".jsx"))

    const nodes = []
    const edges = []

    if (htmlFile) {
        nodes.push({
            id: "ui-dom",
            label: htmlFile.name,
            role: "UI Structure & DOM",
            detail: domIds.length ? `Elements: #${domIds.slice(0, 4).join(", #")}` : "Rendered DOM tree",
            file: htmlFile.name,
            line: 1,
            layer: "frontend"
        })
    }
    if (cssFile) {
        nodes.push({
            id: "ui-style",
            label: cssFile.name,
            role: "Visual Tokens & Layout",
            detail: "CSS Variables, Grid/Flexbox & States",
            file: cssFile.name,
            line: 1,
            layer: "styling"
        })
        if (htmlFile) {
            edges.push({ from: "ui-style", to: "ui-dom", label: "Styles DOM" })
        }
    }
    if (jsFile) {
        nodes.push({
            id: "logic-core",
            label: functions[0] ? `${functions[0].name}()` : jsFile.name,
            role: "Application Logic",
            detail: functions.length ? `${functions.length} function(s) parsed via AST` : "Script execution",
            file: jsFile.name,
            line: functions[0]?.line || 1,
            layer: "logic"
        })
        if (htmlFile) {
            edges.push({ from: "ui-dom", to: "logic-core", label: "Events / Queries" })
            edges.push({ from: "logic-core", to: "ui-dom", label: "Updates View" })
        }
    }
    if (hasFetch) {
        nodes.push({
            id: "ext-api",
            label: "External API / HTTP",
            role: "Network I/O",
            detail: "Async fetch() requests",
            file: jsFile?.name || "script.js",
            line: concepts.find((c) => c.slug === "api-fetch")?.startLine || 1,
            layer: "network"
        })
        if (jsFile) {
            edges.push({ from: "logic-core", to: "ext-api", label: "Async Request" })
        }
    }
    if (hasStorage) {
        nodes.push({
            id: "local-state",
            label: "Browser Storage",
            role: "State Persistence",
            detail: "localStorage read/write",
            file: jsFile?.name || "script.js",
            line: concepts.find((c) => c.slug === "state-persistence")?.startLine || 1,
            layer: "storage"
        })
        if (jsFile) {
            edges.push({ from: "logic-core", to: "local-state", label: "Reads / Saves State" })
        }
    }

    return {
        concepts,
        functions,
        complexity: {
            estimatedTime: timeComplexity,
            estimatedSpace: spaceComplexity,
            maxLoopDepth,
            loopCount,
            hasAsync,
            hasTryCatch,
            reason: complexityReason,
            methodology: "Deterministic Acorn AST static analysis (estimated complexity, not a formal mathematical proof)."
        },
        xray: {
            nodes,
            edges,
            totalFiles: files.length,
            totalLines: files.reduce((sum, f) => sum + String(f.content || "").split(/\r?\n/).length, 0)
        }
    }
}
