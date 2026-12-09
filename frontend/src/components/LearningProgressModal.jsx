import React, { useEffect, useState } from 'react'
import { Activity, Award, BookOpen, CheckCircle2, Cpu, X, Zap } from 'lucide-react'
import { useSelector } from 'react-redux'
import api from '../../utils/axios'

function LearningProgressModal({ open, onClose }) {
  const { userData } = useSelector(state => state.user)
  const [telemetry, setTelemetry] = useState(null)

  useEffect(() => {
    if (!open) return
    api.get("/api/agent/telemetry")
      .then(({ data }) => setTelemetry(data))
      .catch(() => setTelemetry(null))
  }, [open])

  if (!open) return null

  const masteryEntries = Object.entries(userData?.conceptMastery || {})

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4'>
      <div className='w-full max-w-2xl bg-[#111318] border border-white/[0.1] rounded-2xl p-5 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto'>
        <div className='flex items-center justify-between border-b border-white/[0.07] pb-3'>
          <div className='flex items-center gap-2'>
            <Award size={18} className='text-emerald-400' />
            <h3 className='text-sm font-semibold text-white'>Learning Progress &amp; AI Observability</h3>
          </div>
          <button onClick={onClose} className='text-slate-400 hover:text-white cursor-pointer'>
            <X size={16} />
          </button>
        </div>

        {/* Summary Stats */}
        <div className='grid grid-cols-2 sm:grid-cols-4 gap-2.5'>
          <div className='bg-[#161921] border border-white/[0.08] rounded-xl p-3'>
            <div className='text-[10px] text-slate-400 uppercase'>Independence</div>
            <div className='text-lg font-bold text-emerald-400 mt-0.5'>{Math.round(userData?.independenceScore ?? 15)}%</div>
          </div>
          <div className='bg-[#161921] border border-white/[0.08] rounded-xl p-3'>
            <div className='text-[10px] text-slate-400 uppercase'>Active Level</div>
            <div className='text-sm font-bold text-white capitalize mt-1'>{userData?.experienceLevel || "beginner"}</div>
          </div>
          <div className='bg-[#161921] border border-white/[0.08] rounded-xl p-3'>
            <div className='text-[10px] text-slate-400 uppercase'>Cache Hit Rate</div>
            <div className='text-lg font-bold text-cyan-400 mt-0.5'>{telemetry?.cacheHitRate ?? 0}%</div>
          </div>
          <div className='bg-[#161921] border border-white/[0.08] rounded-xl p-3'>
            <div className='text-[10px] text-slate-400 uppercase'>Avg Latency</div>
            <div className='text-lg font-bold text-amber-400 mt-0.5'>{telemetry?.avgLatencyMs ?? 0}ms</div>
          </div>
        </div>

        {/* Concept Mastery */}
        <div className='space-y-2'>
          <div className='flex items-center gap-1.5 text-xs font-semibold text-slate-200'>
            <BookOpen size={13} className='text-indigo-400' />
            Concept Mastery ({masteryEntries.length})
          </div>
          {masteryEntries.length === 0 ? (
            <div className='p-3 rounded-xl bg-[#161921] border border-white/[0.06] text-xs text-slate-400'>
              Build a project and answer Quick Understanding Checks in the Learn tab to track concept mastery.
            </div>
          ) : (
            <div className='grid grid-cols-1 sm:grid-cols-2 gap-2'>
              {masteryEntries.map(([slug, info]) => (
                <div key={slug} className='p-2.5 rounded-xl bg-[#161921] border border-white/[0.07] flex items-center justify-between'>
                  <div>
                    <div className='text-xs font-semibold text-white'>{slug}</div>
                    <div className='text-[10.5px] text-slate-400 capitalize'>{String(info.status || "introduced").replace(/_/g, " ")}</div>
                  </div>
                  <span className='inline-flex items-center gap-1 text-xs font-semibold text-emerald-300'>
                    <CheckCircle2 size={12} /> {info.score || 25}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent AI Telemetry */}
        {telemetry?.events?.length > 0 && (
          <div className='space-y-2'>
            <div className='flex items-center gap-1.5 text-xs font-semibold text-slate-200'>
              <Activity size={13} className='text-cyan-400' />
              Recent Agent Runs
            </div>
            <div className='space-y-1 max-h-36 overflow-y-auto'>
              {telemetry.events.slice(0, 6).map((ev, i) => (
                <div key={i} className='px-3 py-1.5 rounded-lg bg-[#161921] border border-white/[0.06] flex items-center justify-between text-[11px]'>
                  <span className='text-slate-200 font-medium flex items-center gap-1.5'>
                    <Cpu size={11} className='text-indigo-400' />
                    {ev.agent} ({ev.modelUsed || "groq"})
                  </span>
                  <span className='text-slate-400 flex items-center gap-1'>
                    <Zap size={10} className='text-amber-400' />
                    {ev.latencyMs}ms {ev.cacheHit ? "• Cache" : ""}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default LearningProgressModal
