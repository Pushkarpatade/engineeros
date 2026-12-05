import React, { useState } from 'react'
import { ChevronDown, ChevronRight, Cpu, ShieldCheck, Sparkles } from 'lucide-react'

const COMPLEXITY_FRIENDLY = {
  "O(1)": {
    meaning: "Your code takes the same instant time no matter how many items you have.",
    visual: ["1 item -> 1 step", "10 items -> 1 step", "100 items -> 1 step"]
  },
  "O(N)": {
    meaning: "If the number of items doubles, the amount of checking roughly doubles.",
    visual: ["1 item -> 1 check", "5 items -> 5 checks", "10 items -> 10 checks"]
  },
  "O(N²)": {
    meaning: "Nested loops check every item against every other item, so work grows fast as data grows.",
    visual: ["2 items -> 4 checks", "5 items -> 25 checks", "10 items -> 100 checks"]
  }
}

function IntelligencePanel({ engineeros, onJumpToCode }) {
  const [expandedIdx, setExpandedIdx] = useState(0)
  const [showLearnMore, setShowLearnMore] = useState({})
  const [showSecurityDetails, setShowSecurityDetails] = useState(false)

  if (!engineeros) {
    return (
      <div className='p-6 text-center text-slate-500 text-xs'>
        Engineering Insights will appear once code is generated.
      </div>
    )
  }

  const insights = engineeros.intelligenceInsights || []
  const security = engineeros.security
  const complexity = engineeros.complexity
  const timeKey = complexity?.estimatedTime || "O(1)"
  const compInfo = COMPLEXITY_FRIENDLY[timeKey] || {
    meaning: complexity?.reason || "Measures how the time taken by your code grows as data increases.",
    visual: ["Small data -> Fast", "Larger data -> More steps"]
  }

  return (
    <div className='h-full overflow-y-auto p-4 space-y-3.5 text-slate-200 [scrollbar-width:thin]'>
      {/* Header */}
      <div className='bg-[#151820] border border-white/[0.08] rounded-xl px-3.5 py-2.5'>
        <div className='flex items-center justify-between'>
          <div className='flex items-center gap-1.5 text-xs font-semibold text-white'>
            <Sparkles size={13} className='text-amber-400' />
            Engineering Insights
          </div>
          <span className='text-[10px] px-2 py-0.5 rounded-full bg-white/[0.06] text-slate-300'>
            {(engineeros.experienceLevel || "beginner").toUpperCase()}
          </span>
        </div>
        <p className='text-[11px] text-slate-400 mt-1'>
          Simple, code-connected explanations of speed, safety, and structure.
        </p>
      </div>

      {/* How fast is your code? (Student-First Complexity) */}
      <div className='bg-[#151820] border border-white/[0.08] rounded-xl p-3.5 space-y-2'>
        <div className='flex items-center justify-between'>
          <div className='flex items-center gap-1.5 text-xs font-semibold text-cyan-300'>
            <Cpu size={13} />
            How fast is your code?
          </div>
          <span className='text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/25'>
            {timeKey}
          </span>
        </div>
        <p className='text-[11.5px] text-slate-200'>{compInfo.meaning}</p>
        <div className='flex flex-wrap gap-1.5'>
          {compInfo.visual.map((v, i) => (
            <span key={i} className='text-[10.5px] px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.08] text-slate-300'>
              {v}
            </span>
          ))}
        </div>
        <div className='text-[10.5px] text-slate-400'>
          <strong className='text-slate-300'>Memory (Space):</strong> {complexity?.estimatedSpace || "O(1)"} — how much extra memory your app uses while running.
        </div>
        <div className='text-[10px] text-slate-500 italic'>
          Static AST estimate based on loop depth (not a formal proof).
        </div>
      </div>

      {/* Security Check (Plain English) */}
      <div className='bg-[#151820] border border-white/[0.08] rounded-xl p-3.5 space-y-2'>
        <div className='flex items-center justify-between'>
          <div className='flex items-center gap-1.5 text-xs font-semibold text-emerald-300'>
            <ShieldCheck size={14} />
            Security Check
          </div>
          <span className={`text-[10px] px-2 py-0.5 rounded-full border ${
            security?.findings?.length === 0
              ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/25"
              : "bg-amber-500/10 text-amber-300 border-amber-500/25"
          }`}>
            {security?.findings?.length || 0} issue(s)
          </span>
        </div>
        <p className='text-[11.5px] text-slate-200'>
          {security?.findings?.length === 0
            ? "Your code was checked for common security problems. No critical patterns were detected by this scan."
            : "Some risky patterns were found in your code. Click a finding below to inspect and fix it."}
        </p>

        {security?.findings?.length > 0 && (
          <div className='space-y-1.5'>
            {security.findings.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => onJumpToCode?.(f.file, f.line)}
                className='w-full text-left p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] cursor-pointer'
              >
                <div className='font-semibold text-amber-300'>{f.title} ({f.file}:L{f.line})</div>
                <div className='text-slate-300 mt-0.5'>{f.recommendation}</div>
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowSecurityDetails(!showSecurityDetails)}
          className='text-[10.5px] text-indigo-300 hover:text-indigo-200 cursor-pointer'
        >
          {showSecurityDetails ? "Hide details" : "What was checked & what could go wrong?"}
        </button>

        {showSecurityDetails && (
          <div className='text-[11px] text-slate-400 space-y-1 pt-1 border-t border-white/[0.06]'>
            <div><strong className='text-slate-300'>Checked:</strong> Unsafe dynamic code (`eval`), XSS script injection (`innerHTML`), SQL concatenation, and hardcoded API keys.</div>
            <div><strong className='text-slate-300'>Prevention:</strong> Always validate user inputs and use `textContent` instead of raw HTML injection.</div>
            <div className='italic text-[10px] text-slate-500'>Note: Automated scans reduce risk but never guarantee 100% security.</div>
          </div>
        )}
      </div>

      {/* Simple 5-Point Insight Cards */}
      <div className='space-y-2'>
        <div className='text-[10.5px] font-semibold uppercase tracking-wider text-slate-400'>
          Code Insights ({insights.length})
        </div>

        {insights.length === 0 ? (
          <div className='p-3.5 rounded-xl bg-[#151820] border border-white/[0.06] text-xs text-slate-400'>
            Generate a new project to view code-specific Engineering Insights.
          </div>
        ) : (
          insights.map((item, idx) => {
            const isOpen = expandedIdx === idx
            const deepOpen = Boolean(showLearnMore[idx])
            return (
              <div key={idx} className='bg-[#151820] border border-white/[0.08] rounded-xl overflow-hidden'>
                <button
                  type="button"
                  onClick={() => setExpandedIdx(isOpen ? -1 : idx)}
                  className='w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-left hover:bg-white/[0.03] cursor-pointer'
                >
                  <div className='min-w-0'>
                    <span className='text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/[0.06] text-amber-300'>
                      {item.domain}
                    </span>
                    <div className='text-xs font-semibold text-white mt-1 truncate'>{item.title}</div>
                  </div>
                  {isOpen ? <ChevronDown size={14} className='text-slate-400 shrink-0' /> : <ChevronRight size={14} className='text-slate-400 shrink-0' />}
                </button>

                {isOpen && (
                  <div className='px-3.5 pb-3 pt-1 border-t border-white/[0.06] space-y-1.5 text-[11.5px] leading-relaxed'>
                    <div><strong className='text-white'>1. What is it? </strong><span className='text-slate-300'>{item.detected}</span></div>
                    <div><strong className='text-white'>2. Why is it used? </strong><span className='text-slate-300'>{item.whyItMatters}</span></div>
                    <div><strong className='text-cyan-300'>3. How it works: </strong><span className='text-slate-300'>{item.currentBehavior}</span></div>
                    <button
                      type="button"
                      onClick={() => setShowLearnMore(p => ({ ...p, [idx]: !deepOpen }))}
                      className='text-[10.5px] text-indigo-300 hover:text-indigo-200 cursor-pointer pt-0.5'
                    >
                      {deepOpen ? "Hide Learn more" : "5. Learn more (technical depth)"}
                    </button>
                    {deepOpen && (
                      <div className='p-2 rounded-lg bg-black/30 border border-white/[0.06] text-[11px] space-y-1'>
                        <div className='text-emerald-300'><strong>Better approach:</strong> {item.betterApproach}</div>
                        <div className='text-slate-400'><strong>Impact:</strong> {item.impact}</div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

export default IntelligencePanel
