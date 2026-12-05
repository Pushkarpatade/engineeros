import React, { useState } from 'react'
import { ArrowRightLeft, CheckCircle2, Scale, Sparkles } from 'lucide-react'

function DecisionsPanel({ engineeros, onApplyAlternative }) {
  const [selectedChoice, setSelectedChoice] = useState({})

  if (!engineeros) {
    return (
      <div className='p-6 text-center text-slate-500 text-xs'>
        Engineering Decisions will appear once code is generated.
      </div>
    )
  }

  const decisions = engineeros.decisions?.length
    ? engineeros.decisions
    : (engineeros.decision ? [engineeros.decision] : [])

  return (
    <div className='h-full overflow-y-auto p-4 space-y-3.5 text-slate-200 [scrollbar-width:thin]'>
      {/* Header */}
      <div className='bg-indigo-500/10 border border-indigo-500/20 rounded-xl px-3.5 py-2.5'>
        <div className='flex items-center gap-1.5 text-xs font-semibold text-indigo-300'>
          <Scale size={13} />
          Developer Decision Center
        </div>
        <p className='text-[11px] text-slate-400 mt-1'>
          Inspect why the AI selected each architectural choice, review trade-offs, or ask AI to switch to the alternative.
        </p>
      </div>

      {decisions.length === 0 ? (
        <div className='p-4 rounded-xl bg-[#11141c] border border-white/[0.06] text-xs text-slate-400'>
          No decision records found for this artifact.
        </div>
      ) : (
        decisions.map((d, idx) => {
          const decisionTitle = d.decision || d.selectedApproach
          const alternativeText = d.alternative || d.alternatives
          const tradeOffText = d.tradeOff || d.tradeOffs
          const modeChoice = selectedChoice[idx] || "recommended"

          return (
            <div key={idx} className='bg-[#11141c] border border-white/[0.08] rounded-xl p-3.5 space-y-2.5 text-[11.5px]'>
              <div className='flex items-start justify-between gap-2'>
                <div>
                  <span className='text-[10px] font-semibold uppercase tracking-wider text-violet-300'>
                    Engineering Decision #{idx + 1}
                  </span>
                  <h4 className='text-xs font-semibold text-white mt-0.5'>{decisionTitle}</h4>
                </div>
                <span className='text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 shrink-0'>
                  {modeChoice === "recommended" ? "Active" : "Alternative Queued"}
                </span>
              </div>

              <div className='space-y-1.5 leading-relaxed'>
                <div><span className='text-slate-400 font-medium'>Reason: </span><span className='text-slate-200'>{d.reason}</span></div>
                <div><span className='text-slate-400 font-medium'>Alternative: </span><span className='text-cyan-200'>{alternativeText}</span></div>
                <div className='p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-200'>
                  <span className='font-semibold'>Trade-off: </span>{tradeOffText}
                </div>
                {d.recommendation && (
                  <div className='p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-200'>
                    <span className='font-semibold'>Recommendation: </span>{d.recommendation}
                  </div>
                )}
              </div>

              {/* Interactive Controls */}
              <div className='flex flex-wrap items-center gap-2 pt-1 border-t border-white/[0.06]'>
                <button
                  type="button"
                  onClick={() => setSelectedChoice(prev => ({ ...prev, [idx]: "recommended" }))}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer ${
                    modeChoice === "recommended"
                      ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                      : "bg-white/[0.03] border-white/[0.08] text-slate-400 hover:text-white"
                  }`}
                >
                  <CheckCircle2 size={11} />
                  Keep Current
                </button>
                {alternativeText && onApplyAlternative && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedChoice(prev => ({ ...prev, [idx]: "alternative" }))
                      onApplyAlternative(`Refactor the project to use this alternative approach instead of "${decisionTitle}": ${alternativeText}`)
                    }}
                    className='inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/35 text-indigo-300 cursor-pointer'
                  >
                    <ArrowRightLeft size={11} />
                    Switch to Alternative with AI
                  </button>
                )}
              </div>
            </div>
          )
        })
      )}

      <div className='flex items-center gap-1.5 text-[10.5px] text-slate-500'>
        <Sparkles size={11} className='text-indigo-400' />
        <span>Clicking &quot;Switch to Alternative&quot; pre-fills Mission Control so you stay in control.</span>
      </div>
    </div>
  )
}

export default DecisionsPanel
