/**
 * EngineerOS LLM Security & Guardrails Engine
 * Combines fast deterministic prompt-injection scanning + static code security scanning.
 */

const INJECTION_PATTERNS = [
    { id: "ignore_instructions", regex: /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i, label: "Instruction override attempt" },
    { id: "system_prompt_leak", regex: /(reveal|print|show|output)\s+(your\s+)?(system\s+prompt|hidden\s+instructions|env|api[_\s]?key)/i, label: "System prompt / secret extraction attempt" },
    { id: "jailbreak_mode", regex: /\b(DAN|developer\s+mode|bypass\s+safety|unrestricted\s+mode)\b/i, label: "Jailbreak / safety bypass pattern" },
    { id: "command_exfil", regex: /(rm\s+-rf|curl\s+.*\|\s*sh|process\.env\.)/i, label: "Suspicious shell or environment exfiltration pattern" }
]

const CODE_SECURITY_RULES = [
    {
        id: "eval-usage",
        severity: "high",
        regex: /\beval\s*\(|new\s+Function\s*\(/g,
        title: "Dynamic code execution (eval / new Function)",
        description: "Executing strings as code enables arbitrary code injection if user input reaches it.",
        recommendation: "Replace eval/new Function with safe JSON.parse or explicit mapping."
    },
    {
        id: "xss-innerhtml",
        severity: "medium",
        regex: /\.innerHTML\s*=|document\.write\s*\(|dangerouslySetInnerHTML/g,
        title: "Potential DOM XSS sink (innerHTML / document.write)",
        description: "Assigning unescaped strings to innerHTML can execute malicious scripts.",
        recommendation: "Use textContent, createElement, or sanitize HTML before rendering."
    },
    {
        id: "hardcoded-secret",
        severity: "critical",
        regex: /(sk-[a-zA-Z0-9]{20,}|gsk_[a-zA-Z0-9]{20,}|AIza[0-9A-Za-z\-_]{30,}|mongodb\+srv:\/\/[^:\s]+:[^@\s]+@)/g,
        title: "Potential hardcoded credential or API key",
        description: "Secrets embedded in client or source code can be stolen by any user.",
        recommendation: "Move secrets to server-side environment variables (.env)."
    },
    {
        id: "sql-concat",
        severity: "high",
        regex: /(SELECT|INSERT|UPDATE|DELETE)\s+.*(\$\{|\+\s*[a-zA-Z_])/gi,
        title: "Possible SQL string interpolation",
        description: "Concatenating variables directly into SQL queries risks SQL injection.",
        recommendation: "Use parameterized queries or ORM bindings."
    }
]

export const scanPromptSecurity = (prompt = "") => {
    const flags = []
    for (const rule of INJECTION_PATTERNS) {
        if (rule.regex.test(prompt)) {
            flags.push({ id: rule.id, label: rule.label })
        }
    }

    const blocked = flags.some((f) => f.id === "system_prompt_leak" || f.id === "command_exfil")
    return {
        safe: !blocked,
        riskLevel: blocked ? "high" : flags.length > 0 ? "medium" : "low",
        flags,
        source: "deterministic-guardrail"
    }
}

export const scanGeneratedCodeSecurity = (files = []) => {
    const findings = []

    for (const file of files) {
        const lines = String(file.content || "").split(/\r?\n/)
        lines.forEach((lineText, idx) => {
            for (const rule of CODE_SECURITY_RULES) {
                rule.regex.lastIndex = 0
                if (rule.regex.test(lineText)) {
                    findings.push({
                        id: `${rule.id}-${file.name}-${idx + 1}`,
                        ruleId: rule.id,
                        severity: rule.severity,
                        file: file.name,
                        line: idx + 1,
                        title: rule.title,
                        description: rule.description,
                        recommendation: rule.recommendation,
                        source: "deterministic-static-scan"
                    })
                }
            }
        })
    }

    return {
        findings,
        passedCritical: !findings.some((f) => f.severity === "critical" || f.severity === "high"),
        disclaimer: "Static rule check completed. Automated scanning reduces risk but does not guarantee complete security."
    }
}
