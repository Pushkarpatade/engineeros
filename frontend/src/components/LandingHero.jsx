import React, { useState } from 'react'
import { ArrowUpRight, Cpu, GraduationCap, Loader2, ShieldCheck, Sparkles, X, Zap } from 'lucide-react'
import { FcGoogle } from 'react-icons/fc'
import { signInWithPopup } from 'firebase/auth'
import { auth, googleProvider, isFirebaseEnabled } from '../../utils/firebase'
import api from '../../utils/axios'

const EXPERIENCE_LEVELS = [
  { id: "beginner", label: "Beginner", desc: "Simple meaning, HTML/CSS/JS fundamentals & visual flows", icon: GraduationCap },
  { id: "intermediate", label: "Intermediate", desc: "APIs, state flow, debugging & engineering decisions", icon: Zap },
  { id: "advanced", label: "Advanced", desc: "Scalability, security hardening, complexity & trade-offs", icon: Cpu }
]

function LandingHero({ onAuthenticated }) {
  const [experienceLevel, setExperienceLevel] = useState("beginner")
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [authMode, setAuthMode] = useState("login")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [errorMsg, setErrorMsg] = useState("")
  const [loadingAuth, setLoadingAuth] = useState(false)

  const handleGuestLogin = async () => {
    setErrorMsg("")
    setLoadingAuth(true)
    try {
      const { data } = await api.post("/api/auth/guest", { experienceLevel })
      onAuthenticated(data)
    } catch (error) {
      setErrorMsg(error?.response?.data?.message || "Failed to start guest session.")
    } finally {
      setLoadingAuth(false)
    }
  }

  const handleEmailAuth = async (e) => {
    e.preventDefault()
    setErrorMsg("")
    setLoadingAuth(true)
    try {
      const endpoint = authMode === "register" ? "/api/auth/register" : "/api/auth/login-email"
      const payload = authMode === "register"
        ? { name, email, password, experienceLevel }
        : { email, password }
      const { data } = await api.post(endpoint, payload)
      onAuthenticated(data)
    } catch (error) {
      setErrorMsg(error?.response?.data?.message || "Authentication failed.")
    } finally {
      setLoadingAuth(false)
    }
  }

  const googleLogin = async () => {
    if (!isFirebaseEnabled) return
    setErrorMsg("")
    setLoadingAuth(true)
    try {
      const cred = await signInWithPopup(auth, googleProvider)
      const token = await cred.user.getIdToken()
      const { data } = await api.post("/api/auth/login", { token })
      onAuthenticated(data)
    } catch (error) {
      setErrorMsg(error?.response?.data?.message || error.message || "Google sign-in failed.")
    } finally {
      setLoadingAuth(false)
    }
  }

  return (
    <div className='relative min-h-screen w-full bg-[#090b10] text-slate-100 overflow-x-hidden overflow-y-auto flex flex-col justify-between px-6 sm:px-10 lg:px-14 py-8'>
      {/* Subtle Ambient Dot-Matrix & Radial Visual Accent (zero external asset dependencies) */}
      <div
        aria-hidden="true"
        className='pointer-events-none absolute inset-0 opacity-30'
        style={{
          backgroundImage: "radial-gradient(rgba(129, 140, 248, 0.35) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
          maskImage: "radial-gradient(circle at 74% 46%, black 0%, rgba(0,0,0,0.45) 40%, transparent 72%)",
          WebkitMaskImage: "radial-gradient(circle at 74% 46%, black 0%, rgba(0,0,0,0.45) 40%, transparent 72%)"
        }}
      />
      <div
        aria-hidden="true"
        className='pointer-events-none absolute right-[-8%] top-[12%] w-[460px] h-[460px] rounded-full bg-gradient-to-br from-indigo-500/20 via-violet-500/15 to-cyan-500/10 blur-3xl'
      />

      {/* Top Brand Bar */}
      <header className='relative z-10 flex items-center justify-between'>
        <div className='flex items-center gap-2.5'>
          <div className='w-8 h-8 rounded-full bg-white text-black flex items-center justify-center font-bold text-sm shadow'>
            E
          </div>
          <span className='text-sm font-semibold tracking-tight text-white'>EngineerOS</span>
          <span className='text-[10px] font-medium px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/25'>
            2.0
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowAuthModal(true)}
          className='px-4 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-slate-200 transition-all cursor-pointer'
        >
          Sign In
        </button>
      </header>

      {/* Main Editorial Hero Headline (Image 2 Inspired) */}
      <main className='relative z-10 my-auto py-10 flex flex-col gap-8'>
        <div className='max-w-4xl'>
          <h1 className='text-4xl sm:text-6xl lg:text-[72px] font-semibold tracking-[-0.035em] leading-[1.03] text-white'>
            Build real code.
            <br />
            <span className='text-slate-400/75'>Understand every line.</span>
          </h1>
        </div>

        {/* Horizontal 3-Part Editorial Metadata Strip */}
        <div className='grid grid-cols-1 sm:grid-cols-3 items-center gap-2 text-[10.5px] font-medium uppercase tracking-[0.14em] text-slate-400 border-y border-white/[0.07] py-3'>
          <div>SOLVING AI CODING DEPENDENCY • EST. 2026</div>
          <div className='sm:text-center text-indigo-300'>(ADAPTIVE LEARNING IDE)</div>
          <div className='sm:text-right'>BUILD + UNDERSTAND + ANALYZE + IMPROVE ↓</div>
        </div>

        {/* Bottom Split: Left Floating Action Card + Right Mission Statement */}
        <div className='flex flex-col lg:flex-row items-stretch lg:items-end justify-between gap-6 pt-2'>
          {/* Left Floating Workspace Launch Card */}
          <div className='w-full max-w-[430px] bg-[#12151f]/90 backdrop-blur-xl border border-white/[0.1] rounded-3xl p-5 shadow-2xl space-y-4'>
            <div className='flex items-start gap-3'>
              <div className='w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shrink-0 shadow-lg shadow-indigo-500/20'>
                <Sparkles size={18} className='text-white' />
              </div>
              <div>
                <div className='text-sm font-semibold text-white'>EngineerOS Studio</div>
                <div className='text-[11.5px] text-slate-400'>
                  Side-by-side Coding, X-Ray, Engineering Intelligence &amp; Decisions
                </div>
              </div>
            </div>

            {/* Experience Level Selector */}
            <div className='space-y-1.5'>
              <div className='text-[10.5px] uppercase tracking-wider text-slate-400 font-semibold'>
                Choose Engineering Level
              </div>
              <div className='grid grid-cols-3 gap-1.5'>
                {EXPERIENCE_LEVELS.map((lvl) => {
                  const Icon = lvl.icon
                  const active = experienceLevel === lvl.id
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => setExperienceLevel(lvl.id)}
                      className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                        active
                          ? "bg-white text-black border-white shadow"
                          : "bg-white/[0.04] border-white/[0.08] text-slate-300 hover:bg-white/[0.08]"
                      }`}
                    >
                      <Icon size={13} />
                      <span>{lvl.label}</span>
                    </button>
                  )
                })}
              </div>
              <p className='text-[11px] text-slate-400'>
                {EXPERIENCE_LEVELS.find(l => l.id === experienceLevel)?.desc}
              </p>
            </div>

            {/* Primary Actions */}
            <div className='flex flex-col sm:flex-row gap-2'>
              <button
                type="button"
                disabled={loadingAuth}
                onClick={handleGuestLogin}
                className='flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-white text-black hover:bg-slate-200 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50'
              >
                {loadingAuth ? <Loader2 size={14} className='animate-spin' /> : <ArrowUpRight size={14} />}
                Try Guest Demo
              </button>
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className='py-2.5 px-4 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-slate-200 transition-all cursor-pointer'
              >
                Email / Sign In
              </button>
            </div>

            {errorMsg && !showAuthModal && (
              <p className='text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-1.5'>
                {errorMsg}
              </p>
            )}

            <div className='flex items-center gap-2 text-[11px] text-slate-500 pt-1 border-t border-white/[0.06]'>
              <ShieldCheck size={13} className='text-emerald-400 shrink-0' />
              <span>100 free credits included. Works instantly on phone or desktop.</span>
            </div>
          </div>

          {/* Right Concise Brand Statement + CTA */}
          <div className='max-w-sm space-y-4 lg:text-right'>
            <p className='text-xs sm:text-[13px] uppercase tracking-wider leading-relaxed text-slate-300/90'>
              An AI-powered engineering workspace that builds real software while automatically teaching you the architecture, security, complexity, and decisions behind every line.
            </p>
            <div className='flex lg:justify-end'>
              <button
                type="button"
                disabled={loadingAuth}
                onClick={handleGuestLogin}
                className='inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-500/25 transition-all cursor-pointer'
              >
                <span>Launch Workspace</span>
                <ArrowUpRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Founder & Copyright Footer */}
      <footer className='relative z-10 pt-6 mt-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500'>
        <div>
          Founder: <span className='text-slate-300 font-medium'>Pushkar Patade</span> • Co-Founder: <span className='text-slate-300 font-medium'>Harshal Bhor</span>
        </div>
        <div>
          © {new Date().getFullYear()} EngineerOS. All rights reserved.
        </div>
      </footer>

      {/* Sign In / Create Account Modal */}
      {showAuthModal && (
        <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4'>
          <div className='w-full max-w-[390px] bg-[#131620] border border-white/[0.1] rounded-2xl p-6 space-y-4 shadow-2xl relative'>
            <button
              type="button"
              onClick={() => setShowAuthModal(false)}
              className='absolute top-4 right-4 text-slate-400 hover:text-white cursor-pointer'
            >
              <X size={16} />
            </button>

            <div>
              <h2 className='text-base font-semibold text-white'>Sign In to EngineerOS 2.0</h2>
              <p className='text-xs text-slate-400 mt-0.5'>Save your projects, concept mastery &amp; Independence Score.</p>
            </div>

            <div className='flex gap-1.5 bg-white/[0.04] p-1 rounded-xl border border-white/[0.06]'>
              <button
                type="button"
                onClick={() => { setAuthMode("login"); setErrorMsg("") }}
                className={`flex-1 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                  authMode === "login" ? "bg-white/[0.1] text-white" : "text-slate-400"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setAuthMode("register"); setErrorMsg("") }}
                className={`flex-1 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                  authMode === "register" ? "bg-white/[0.1] text-white" : "text-slate-400"
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleEmailAuth} className='space-y-2.5'>
              {authMode === "register" && (
                <input
                  type="text"
                  placeholder="Full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className='w-full px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-sm text-white placeholder:text-slate-500 outline-none focus:border-indigo-500'
                />
              )}
              <input
                type="email"
                required
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className='w-full px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-sm text-white placeholder:text-slate-500 outline-none focus:border-indigo-500'
              />
              <input
                type="password"
                required
                minLength={6}
                placeholder="Password (min 6 chars)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className='w-full px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-sm text-white placeholder:text-slate-500 outline-none focus:border-indigo-500'
              />
              {errorMsg && (
                <p className='text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-1.5'>
                  {errorMsg}
                </p>
              )}
              <button
                type="submit"
                disabled={loadingAuth}
                className='w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-50'
              >
                {authMode === "register" ? "Create Account & Launch" : "Sign In"}
              </button>
            </form>

            {isFirebaseEnabled && (
              <button
                type="button"
                disabled={loadingAuth}
                onClick={googleLogin}
                className='w-full flex items-center justify-center gap-2.5 py-2.5 rounded-xl text-xs font-semibold text-black bg-white hover:bg-slate-200 cursor-pointer'
              >
                <FcGoogle size={16} />
                Continue With Google
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default LandingHero
