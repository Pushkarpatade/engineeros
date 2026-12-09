import React, { useState } from 'react'
import { Bug, CheckCircle2, FlaskConical, Loader2, Play, Sparkles, XCircle } from 'lucide-react'
import { useDispatch, useSelector } from 'react-redux'
import api from '../../utils/axios'
import { updateArtifactFile } from '../redux/messageSlice'

function TestingDebugPanel({ activeFile }) {
  const { userData } = useSelector(state => state.user)
  const dispatch = useDispatch()
  const [subTab, setSubTab] = useState("test") // "test" | "debug"

  const [testCode, setTestCode] = useState(
    'test("Basic sanity check", () => {\n  assert(1 + 1 === 2, "Math works");\n});'
  )
  const [runningTests, setRunningTests] = useState(false)
  const [testResult, setTestResult] = useState(null)

  const [errorTrace, setErrorTrace] = useState("")
  const [debugging, setDebugging] = useState(false)
  const [debugResult, setDebugResult] = useState(null)

  const handleRunTests = async () => {
    setRunningTests(true)
    try {
      const jsContent = activeFile?.name?.endsWith(".js") ? activeFile.content : ""
      const { data } = await api.post("/api/agent/run-tests", {
        code: jsContent,
        tests: testCode
      })
      setTestResult(data)
    } catch (error) {
      setTestResult({
        total: 1,
        passed: 0,
        failed: 1,
        results: [{ name: "Request Error", status: "failed", error: error?.response?.data?.message || error.message }]
      })
    } finally {
      setRunningTests(false)
    }
  }

  const handleDebug = async () => {
    if (!errorTrace.trim() && !activeFile?.content) return
    setDebugging(true)
    try {
      const { data } = await api.post("/api/agent/debug", {
        code: activeFile?.content || "",
        errorTrace,
        fileName: activeFile?.name || "script.js",
        experienceLevel: userData?.experienceLevel || "beginner"
      })
      setDebugResult(data)
    } catch (error) {
      setDebugResult({
        rootCause: error?.response?.data?.message || "Failed to debug code.",
        whyItHappened: [],
        fixSummary: ""
      })
    } finally {
      setDebugging(false)
    }
  }

  return (
    <div className='h-full flex flex-col bg-[#111318] text-slate-200'>
      {/* Clean Modern Sub-Tab Switcher */}
      <div className='px-4 pt-3 pb-2 border-b border-white/[0.07] flex items-center justify-between gap-2 shrink-0'>
        <div className='flex items-center gap-1 bg-[#161921] border border-white/[0.08] p-1 rounded-full'>
          <button
            type="button"
            onClick={() => setSubTab("test")}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11.5px] font-semibold transition-all cursor-pointer ${
              subTab === "test" ? "bg-white text-black shadow-sm" : "text-slate-400 hover:text-white"
            }`}
          >
            <FlaskConical size={12} />
            Run Tests
          </button>
          <button
            type="button"
            onClick={() => setSubTab("debug")}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11.5px] font-semibold transition-all cursor-pointer ${
              subTab === "debug" ? "bg-white text-black shadow-sm" : "text-slate-400 hover:text-white"
            }`}
          >
            <Bug size={12} />
            Debug &amp; Fix
          </button>
        </div>
        <span className='text-[11px] text-slate-500 font-mono truncate'>
          {activeFile?.name || "script.js"}
        </span>
      </div>

      {/* Body */}
      <div className='flex-1 overflow-y-auto p-4 space-y-3 [scrollbar-width:thin]'>
        {subTab === "test" ? (
          <div className='space-y-3'>
            <div className='bg-[#161921] border border-white/[0.08] rounded-2xl p-3.5 space-y-2.5'>
              <div className='flex items-center justify-between'>
                <span className='text-xs font-semibold text-white'>Sandboxed JS Assertions</span>
                <button
                  type="button"
                  disabled={runningTests}
                  onClick={handleRunTests}
                  className='inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black text-[11.5px] font-semibold cursor-pointer disabled:opacity-50'
                >
                  {runningTests ? <Loader2 size={12} className='animate-spin' /> : <Play size={12} />}
                  <span>Run</span>
                </button>
              </div>
              <textarea
                rows={5}
                value={testCode}
                onChange={(e) => setTestCode(e.target.value)}
                className='w-full bg-[#0c0e13] border border-white/[0.08] rounded-xl p-3 text-[12px] font-mono text-slate-200 outline-none focus:border-white/[0.2] resize-none'
              />
            </div>

            {testResult && (
              <div className='bg-[#161921] border border-white/[0.08] rounded-2xl p-3.5 space-y-2'>
                <div className='text-xs font-semibold text-slate-200'>
                  {testResult.passed}/{testResult.total} Tests Passed
                </div>
                {testResult.results?.map((r, i) => (
                  <div
                    key={i}
                    className={`p-2.5 rounded-xl border text-[11.5px] flex items-start gap-2 ${
                      r.status === "passed"
                        ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-200"
                        : "bg-red-500/10 border-red-500/25 text-red-200"
                    }`}
                  >
                    {r.status === "passed" ? <CheckCircle2 size={14} className='shrink-0 mt-0.5' /> : <XCircle size={14} className='shrink-0 mt-0.5' />}
                    <div>
                      <div className='font-semibold'>{r.name} {r.durationMs !== undefined ? `(${r.durationMs}ms)` : ""}</div>
                      {r.error && <div className='text-red-300 mt-0.5'>{r.error}</div>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className='space-y-3'>
            <div className='bg-[#161921] border border-white/[0.08] rounded-2xl p-3.5 space-y-2.5'>
              <div className='flex items-center justify-between'>
                <span className='text-xs font-semibold text-white'>Describe Bug or Paste Error</span>
                <button
                  type="button"
                  disabled={debugging}
                  onClick={handleDebug}
                  className='inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-400 hover:bg-amber-300 text-black text-[11.5px] font-semibold cursor-pointer disabled:opacity-50'
                >
                  {debugging ? <Loader2 size={12} className='animate-spin' /> : <Sparkles size={12} />}
                  <span>Analyze &amp; Fix</span>
                </button>
              </div>
              <textarea
                rows={3}
                value={errorTrace}
                onChange={(e) => setErrorTrace(e.target.value)}
                placeholder="Paste any error message or leave blank to scan the active file..."
                className='w-full bg-[#0c0e13] border border-white/[0.08] rounded-xl p-3 text-[12px] text-slate-200 placeholder:text-slate-500 outline-none focus:border-white/[0.2] resize-none'
              />
            </div>

            {debugResult && (
              <div className='bg-[#161921] border border-white/[0.08] rounded-2xl p-4 space-y-2.5 text-[12px]'>
                <div><strong className='text-white'>Root Cause: </strong><span className='text-slate-300'>{debugResult.rootCause}</span></div>
                {debugResult.whyItHappened?.length > 0 && (
                  <ul className='space-y-1 text-slate-300 text-[11.5px]'>
                    {debugResult.whyItHappened.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                )}
                {debugResult.fixSummary && (
                  <div className='p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-200 text-[11.5px]'>
                    <strong>Fix: </strong>{debugResult.fixSummary}
                  </div>
                )}
                {debugResult.fixedCode && activeFile?.name && (
                  <button
                    type="button"
                    onClick={() => dispatch(updateArtifactFile({ fileName: activeFile.name, content: debugResult.fixedCode }))}
                    className='px-3.5 py-1.5 rounded-full bg-white text-black hover:bg-slate-200 text-[11.5px] font-semibold cursor-pointer'
                  >
                    Apply Fix to {activeFile.name}
                  </button>
                )}
                {debugResult.preventionTip && (
                  <div className='text-[11px] text-slate-400 italic'>Tip: {debugResult.preventionTip}</div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default TestingDebugPanel
