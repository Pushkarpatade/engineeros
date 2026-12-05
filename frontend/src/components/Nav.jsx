import { Award, Cpu, GraduationCap, Search, ShieldCheck, Zap } from 'lucide-react'
import React, { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import api from '../../utils/axios'
import { updateUserProgress } from '../redux/userSlice'

const LEVELS = [
  { id: "beginner", label: "Beginner", icon: GraduationCap, dot: "bg-emerald-400" },
  { id: "intermediate", label: "Intermediate", icon: Zap, dot: "bg-amber-400" },
  { id: "advanced", label: "Advanced", icon: Cpu, dot: "bg-cyan-400" }
]

const MODES = [
  { id: "guided", label: "Guided" },
  { id: "collaborative", label: "Collaborative" },
  { id: "challenge", label: "Challenge" },
  { id: "independent", label: "Independent" }
]

function Nav() {
  const { userData } = useSelector(state => state.user)
  const dispatch = useDispatch()
  const [saving, setSaving] = useState(false)
  const [quickAsk, setQuickAsk] = useState("")
  const searchInputRef = useRef(null)

  const activeLevel = userData?.experienceLevel || "beginner"
  const activeMode = userData?.engineeringMode || "guided"
  const independenceScore = userData?.independenceScore ?? 15

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  const handlePreferenceChange = async (updates) => {
    if (!userData || saving) return
    setSaving(true)
    dispatch(updateUserProgress(updates))
    try {
      await api.put("/api/auth/preferences", updates)
    } catch (error) {
      console.error("Failed to update preferences:", error)
    } finally {
      setSaving(false)
    }
  }

  const handleTopAsk = (e) => {
    e.preventDefault()
    if (!quickAsk.trim()) return
    window.dispatchEvent(new CustomEvent("engineeros:send-prompt", { detail: quickAsk.trim() }))
    setQuickAsk("")
  }

  const initials = (userData?.name || "EN")
    .split(/[\s-]+/)
    .map((p) => p[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)

  return (
    <header className='min-h-14 flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 border-b border-white/[0.07] bg-[#0d0f13] shrink-0'>
      {/* Left: Top Command / Ask Bar (Reference Image Style) */}
      <form
        onSubmit={handleTopAsk}
        className='flex-1 min-w-[230px] max-w-[560px] flex items-center gap-2 bg-[#14171f] border border-white/[0.08] rounded-full pl-3.5 pr-1.5 py-1 ml-9 lg:ml-0'
      >
        <Search size={14} className='text-slate-500 shrink-0' />
        <input
          ref={searchInputRef}
          type="text"
          value={quickAsk}
          onChange={(e) => setQuickAsk(e.target.value)}
          placeholder="Ask anything about code, architecture, security, or build an app..."
          className='flex-1 bg-transparent text-xs text-slate-200 placeholder:text-slate-500 outline-none min-w-0'
        />
        <span className='hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-white/[0.05] border border-white/[0.07] rounded'>
          ⌘K
        </span>
        <button
          type="submit"
          className='px-3.5 py-1 rounded-full bg-white text-black hover:bg-slate-200 text-[11.5px] font-semibold transition-colors cursor-pointer shrink-0'
        >
          Ask
        </button>
      </form>

      {/* Right: Level Selector + Mode + Independence + User Pill */}
      {userData && (
        <div className='flex flex-wrap items-center gap-2'>
          {/* Experience Level Pill */}
          <div className='flex items-center gap-1.5 bg-[#14171f] border border-white/[0.08] px-2.5 py-1 rounded-full'>
            <span className={`w-2 h-2 rounded-full ${LEVELS.find(l => l.id === activeLevel)?.dot || "bg-emerald-400"}`} />
            <select
              aria-label="Experience Level"
              value={activeLevel}
              onChange={(e) => handlePreferenceChange({ experienceLevel: e.target.value })}
              className='bg-transparent text-[11.5px] font-medium text-slate-200 outline-none cursor-pointer'
            >
              {LEVELS.map((l) => (
                <option key={l.id} value={l.id} className='bg-[#14171f] text-slate-200'>
                  {l.label} Level
                </option>
              ))}
            </select>
          </div>

          {/* Engineering Mode Pill */}
          <div className='flex items-center gap-1.5 bg-[#14171f] border border-white/[0.08] px-2.5 py-1 rounded-full'>
            <ShieldCheck size={12} className="text-amber-400 shrink-0" />
            <select
              aria-label="Engineering Mode"
              value={activeMode}
              onChange={(e) => handlePreferenceChange({ engineeringMode: e.target.value })}
              className='bg-transparent text-[11.5px] font-medium text-slate-200 outline-none cursor-pointer'
            >
              {MODES.map((m) => (
                <option key={m.id} value={m.id} className='bg-[#14171f] text-slate-200'>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          {/* User + Independence Status Pill (Matching Image 2 Top Right Pill) */}
          <div
            title="Engineering Independence Score (earned via verified code understanding)"
            className='flex items-center gap-2 bg-[#14171f] border border-white/[0.08] pl-1.5 pr-3 py-1 rounded-full'
          >
            <span className='w-6 h-6 rounded-full bg-amber-500 text-black font-bold text-[10px] flex items-center justify-center shrink-0'>
              {initials}
            </span>
            <span className='hidden xl:inline text-[11.5px] font-medium text-slate-200 max-w-[110px] truncate'>
              {userData?.name}
            </span>
            <span className='text-slate-600 hidden xl:inline'>•</span>
            <span className='flex items-center gap-1 text-[11px] font-semibold text-emerald-400'>
              <Award size={12} />
              {Math.round(independenceScore)}% Indep.
            </span>
          </div>
        </div>
      )}
    </header>
  )
}

export default Nav
