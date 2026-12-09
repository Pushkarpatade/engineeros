import { BookOpen, BrainCircuit, Check, Code2, Copy, Cpu, Eye, FileCode2, FlaskConical, GitBranch, Globe, LayoutGrid, Loader2, Maximize2, Minimize2, Monitor, PanelRightClose, PanelRightOpen, Scale, SearchCode, ShieldCheck, Smartphone, Sparkles, Terminal, X } from 'lucide-react'
import React, { Suspense, lazy, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { AnimatePresence, easeInOut, motion } from "motion/react"
import EngineeringXRay from './EngineeringXRay'
import LearningPanel from './LearningPanel'
import IntelligencePanel from './IntelligencePanel'
import DecisionsPanel from './DecisionsPanel'
import TestingDebugPanel from './TestingDebugPanel'
import { updateArtifactFile } from '../redux/messageSlice'
import api from '../../utils/axios'

const Editor = lazy(() => import('@monaco-editor/react'))

const QUICK_LABS = [
  { id: "portfolio", cat: "fullstack", title: "Portfolio UI", subtitle: "React / HTML / TS", icon: LayoutGrid, accent: "text-cyan-400", prompt: "Build a sleek responsive developer portfolio card with project filters" },
  { id: "api-sim", cat: "fullstack", title: "FastAPI + Postgres", subtitle: "REST, Auth & Redis", icon: Globe, accent: "text-emerald-400", prompt: "Build an interactive FastAPI + PostgreSQL + Redis API explorer UI in HTML CSS JS" },
  { id: "python-ds", cat: "ml", title: "Python & Pandas", subtitle: "NumPy, EDA & Features", icon: Terminal, accent: "text-amber-400", prompt: "Build an interactive Data Science EDA & Pandas feature engineering simulator in HTML CSS JS" },
  { id: "ml-sklearn", cat: "ml", title: "ML & PyTorch", subtitle: "Scikit-learn & HF", icon: Cpu, accent: "text-violet-400", prompt: "Build an interactive Machine Learning train/test split & accuracy visualizer in HTML CSS JS" },
  { id: "rag-langgraph", cat: "genai", title: "RAG & LangGraph", subtitle: "Hybrid Search & Agents", icon: Sparkles, accent: "text-indigo-400", prompt: "Build an interactive RAG + LangGraph multi-agent workflow visualizer in HTML CSS JS" },
  { id: "docker-cloud", cat: "fullstack", title: "Docker & Cloud", subtitle: "K8s, CI/CD, AWS/Azure", icon: ShieldCheck, accent: "text-rose-400", prompt: "Build an interactive Docker, CI/CD & Cloud architecture simulator in HTML CSS JS" }
]

function Artifact() {
  const [collapsed, setCollapsed] = useState(false)
  const [wide, setWide] = useState(false)
  const { artifacts } = useSelector(state => state.message)
  const { userData } = useSelector(state => state.user)
  const dispatch = useDispatch()
  const [tab, setTab] = useState("code")
  const [previewDevice, setPreviewDevice] = useState("desktop")
  const [activeFile, setActiveFile] = useState(0)
  const [copied, setCopied] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const editorRef = useRef(null)

  const [selectedCode, setSelectedCode] = useState("")
  const [selectionStartLine, setSelectionStartLine] = useState(1)
  const [explainingSelection, setExplainingSelection] = useState(false)
  const [selectionAnalysis, setSelectionAnalysis] = useState(null)

  // Quick Code Snippet Analyzer on empty/idle right panel
  const [quickSnippet, setQuickSnippet] = useState("")
  const [quickAnalysis, setQuickAnalysis] = useState(null)
  const [analyzingQuick, setAnalyzingQuick] = useState(false)

  const hasArtifact = Boolean(artifacts && artifacts.length > 0)
  const artifact = hasArtifact ? artifacts[0] : null
  const files = artifact?.files || []
  const file = files[activeFile] || files[0]
  const htmlFile = files.find(f => f.name === "index.html")
  const cssFile = files.find(f => f.name === "style.css")
  const jsFile = files.find(f => f.name === "script.js")
  const canPreview = Boolean(htmlFile)
  const engineeros = artifact?.engineeros || null

  const previewDoc = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>${cssFile?.content || ""}</style>
</head>
<body>
  ${htmlFile?.content || ""}
  <script>${jsFile?.content || ""}<\/script>
</body>
</html>`

  const handleCopy = async () => {
    await navigator.clipboard.writeText(file?.content || "")
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleJumpToCode = (fileName, line = 1) => {
    const idx = files.findIndex(f => f.name === fileName)
    if (idx !== -1) setActiveFile(idx)
    setTab("code")
    setTimeout(() => {
      if (editorRef.current) {
        editorRef.current.revealLineInCenter(line || 1)
        editorRef.current.setPosition({ lineNumber: line || 1, column: 1 })
        editorRef.current.focus()
      }
    }, 120)
  }

  const handleUnderstandCode = async () => {
    const targetCode = selectedCode.trim() || file?.content || ""
    if (!targetCode) return
    setExplainingSelection(true)
    try {
      const { data } = await api.post("/api/agent/explain-selection", {
        code: targetCode,
        fileName: file?.name || "code.js",
        startLine: selectedCode.trim() ? selectionStartLine : 1,
        experienceLevel: userData?.experienceLevel || "beginner"
      })
      setSelectionAnalysis(data)
    } catch (error) {
      setSelectionAnalysis({
        fileName: file?.name,
        whatItDoes: error?.response?.data?.message || "Failed to analyze code selection.",
        internalExecution: [],
        conceptsToLearn: []
      })
    } finally {
      setExplainingSelection(false)
    }
  }

  const handleQuickAnalyze = async () => {
    if (!quickSnippet.trim()) return
    setAnalyzingQuick(true)
    try {
      const { data } = await api.post("/api/agent/explain-selection", {
        code: quickSnippet,
        fileName: "pasted-snippet.js",
        experienceLevel: userData?.experienceLevel || "beginner"
      })
      setQuickAnalysis(data)
    } catch (error) {
      setQuickAnalysis({ whatItDoes: error?.response?.data?.message || "Failed to analyze snippet." })
    } finally {
      setAnalyzingQuick(false)
    }
  }

  const handleApplyAlternative = (promptText) => {
    window.dispatchEvent(new CustomEvent("engineeros:prefill-prompt", { detail: promptText }))
  }

  const launchLabPrompt = (promptText) => {
    window.dispatchEvent(new CustomEvent("engineeros:send-prompt", { detail: { prompt: promptText, agent: "coding" } }))
    setMobileOpen(false)
  }

  const detectLanguage = (fileName = "") => {
    const name = fileName.toLowerCase()
    if (name.endsWith(".html")) return "html"
    if (name.endsWith(".css")) return "css"
    if (name.endsWith(".js") || name.endsWith(".jsx")) return "javascript"
    if (name.endsWith(".ts") || name.endsWith(".tsx")) return "typescript"
    if (name.endsWith(".json")) return "json"
    if (name.endsWith(".py")) return "python"
    return "plaintext"
  }

  const tabsList = [
    { id: "code", label: "Code", icon: Code2, show: true },
    { id: "preview", label: "Preview", icon: Eye, show: canPreview },
    { id: "xray", label: "X-Ray", icon: GitBranch, show: Boolean(engineeros) },
    { id: "intel", label: "Intel", icon: BrainCircuit, show: Boolean(engineeros) },
    { id: "decisions", label: "Decisions", icon: Scale, show: Boolean(engineeros) },
    { id: "learn", label: "Learn", icon: BookOpen, show: Boolean(engineeros) },
    { id: "testdebug", label: "Test & Debug", icon: FlaskConical, show: true }
  ].filter(t => t.show)

  // Idle Right Panel (Reference Image 2 Right Panel: 6-Tile Grid + Quick Analyzer)
  const renderEmptyLabsView = (onClose) => (
    <div className='flex flex-col justify-between h-full bg-[#111318] p-4 overflow-y-auto gap-4'>
      <div className='space-y-3'>
        <div className='flex items-start justify-between'>
          <div>
            <h3 className='text-sm font-semibold text-white tracking-tight'>
              Work with Engineering Labs
            </h3>
            <p className='text-[11.5px] text-slate-400 mt-0.5'>
              1-click guided missions, architecture X-Ray &amp; learning labs
            </p>
          </div>
          {onClose && (
            <button onClick={onClose} className='text-slate-400 hover:text-white cursor-pointer'>
              <X size={16} />
            </button>
          )}
        </div>

        {/* 3x2 Tile Grid (Reference Image Style) */}
        <div className='grid grid-cols-2 sm:grid-cols-3 gap-2.5'>
          {QUICK_LABS.map((lab) => {
            const Icon = lab.icon
            return (
              <button
                key={lab.id}
                type="button"
                onClick={() => launchLabPrompt(lab.prompt)}
                className='flex flex-col items-center justify-center text-center gap-1.5 p-3.5 rounded-2xl bg-[#161921] hover:bg-[#1c202b] border border-white/[0.08] hover:border-white/[0.16] transition-all cursor-pointer group'
              >
                <div className='w-8 h-8 rounded-xl bg-white/[0.04] flex items-center justify-center group-hover:scale-105 transition-transform'>
                  <Icon size={16} className={lab.accent} />
                </div>
                <div className='text-xs font-semibold text-slate-100'>{lab.title}</div>
                <div className='text-[10px] text-slate-500'>{lab.subtitle}</div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Bottom Quick Code Understanding Card (Reference Image Bottom-Right Box Style) */}
      <div className='bg-[#151820] border border-white/[0.08] rounded-2xl p-3.5 space-y-2.5'>
        <div className='flex items-center justify-between'>
          <div className='flex items-center gap-1.5 text-xs font-semibold text-white'>
            <FileCode2 size={14} className='text-amber-400' />
            Quick &quot;Understand This Code&quot; Vault
          </div>
          <span className='inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-white/[0.06] text-emerald-300 border border-white/[0.08]'>
            <ShieldCheck size={10} /> Guard
          </span>
        </div>

        <textarea
          rows={3}
          value={quickSnippet}
          onChange={(e) => setQuickSnippet(e.target.value)}
          placeholder="Paste any function, SQL query, or React component to analyze what it does & how it works..."
          className='w-full bg-[#0e1015] border border-white/[0.08] rounded-xl p-2.5 text-[11.5px] font-mono text-slate-200 placeholder:text-slate-600 outline-none focus:border-white/[0.2] resize-none'
        />

        <div className='flex items-center gap-2'>
          <button
            type="button"
            disabled={!quickSnippet.trim() || analyzingQuick}
            onClick={handleQuickAnalyze}
            className='flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-full bg-white text-black hover:bg-slate-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50'
          >
            {analyzingQuick ? <Loader2 size={13} className='animate-spin' /> : <SearchCode size={13} />}
            <span>Analyze &amp; Understand</span>
          </button>
        </div>

        {quickAnalysis && (
          <div className='p-2.5 rounded-xl bg-[#0e1015] border border-white/[0.08] text-[11.5px] space-y-1 max-h-36 overflow-y-auto'>
            <div className='text-white font-semibold'>{quickAnalysis.whatItDoes}</div>
            {quickAnalysis.whyWrittenThisWay && <div className='text-slate-400'>{quickAnalysis.whyWrittenThisWay}</div>}
            {quickAnalysis.betterImplementation && (
              <div className='text-emerald-300'>↳ {quickAnalysis.betterImplementation}</div>
            )}
          </div>
        )}
      </div>
    </div>
  )

  const renderPanelContent = (onClose) => {
    if (!hasArtifact) {
      return renderEmptyLabsView(onClose)
    }

    return (
      <>
        {!collapsed ? (
          <div className='flex flex-col h-full bg-[#111318]'>
            {/* Top Artifact Header */}
            <div className='h-12 px-3 border-b border-white/[0.07] flex items-center gap-2 shrink-0'>
              <button
                className='flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer shrink-0'
                onClick={onClose ?? (() => setCollapsed(true))}
              >
                {onClose ? <X size={15} /> : <PanelRightClose size={15} />}
              </button>

              <div className='flex-1 min-w-0 text-[12px] font-semibold text-slate-100 truncate'>
                {artifact?.title}
              </div>

              {!onClose && (
                <button
                  title={wide ? "Compact width" : "Expand width"}
                  onClick={() => setWide(!wide)}
                  className='hidden xl:flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer shrink-0'
                >
                  {wide ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                </button>
              )}

              <button
                title="Copy active file"
                onClick={handleCopy}
                className='flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer shrink-0'
              >
                {copied ? <Check size={14} className='text-emerald-400' /> : <Copy size={14} />}
              </button>
            </div>

            {/* 6 Workspace Tabs Row (Crisp White Active Pill) */}
            <div className='px-2.5 py-2 border-b border-white/[0.07] bg-[#0e1015] flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden shrink-0'>
              {tabsList.map((t) => {
                const Icon = t.icon
                const active = tab === t.id
                return (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-full transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? "bg-white text-black shadow-sm"
                        : "text-slate-400 hover:text-white hover:bg-white/[0.06]"
                    }`}
                  >
                    <Icon size={11} />
                    <span>{t.label}</span>
                  </button>
                )
              })}
            </div>

            {/* Code File Tabs + "Understand Code" Button */}
            {tab === "code" && (
              <div className='flex items-center justify-between border-b border-white/[0.07] pr-2 bg-[#111318] shrink-0'>
                <div className='flex overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
                  {files.map((f, index) => (
                    <button
                      key={f?.name || index}
                      onClick={() => { setActiveFile(index); setSelectedCode(""); setSelectionAnalysis(null) }}
                      className={`px-3.5 py-2 text-[11px] font-medium whitespace-nowrap border-r border-white/[0.05] relative cursor-pointer ${
                        activeFile === index ? "text-white bg-white/[0.04]" : "text-slate-500 hover:text-slate-300"
                      }`}
                    >
                      {f?.name}
                      {activeFile === index && <div className='absolute bottom-0 left-0 right-0 h-[2px] bg-amber-400' />}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={explainingSelection}
                  onClick={handleUnderstandCode}
                  className='flex items-center gap-1 px-2.5 py-1 rounded-full bg-white text-black hover:bg-slate-200 text-[10.5px] font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50'
                >
                  {explainingSelection ? <Loader2 size={11} className='animate-spin' /> : <SearchCode size={11} />}
                  <span>{selectedCode.trim() ? "Understand Selection" : "Understand Code"}</span>
                </button>
              </div>
            )}

            {tab === "preview" && canPreview && (
              <div className='flex items-center justify-between px-3 py-1.5 border-b border-white/[0.07] bg-[#0e1015] text-[11px] text-slate-400 shrink-0'>
                <span>Sandboxed Live Preview</span>
                <div className='flex items-center gap-1'>
                  <button
                    onClick={() => setPreviewDevice("desktop")}
                    className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full cursor-pointer ${
                      previewDevice === "desktop" ? "bg-white text-black font-semibold" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Monitor size={11} /> Desktop
                  </button>
                  <button
                    onClick={() => setPreviewDevice("mobile")}
                    className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full cursor-pointer ${
                      previewDevice === "mobile" ? "bg-white text-black font-semibold" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Smartphone size={11} /> Mobile
                  </button>
                </div>
              </div>
            )}

            {/* Main Tab Content */}
            <div className='flex-1 overflow-hidden flex flex-col'>
              {tab === "preview" && canPreview && (
                <div className='w-full h-full flex items-center justify-center bg-[#090b0f] p-2'>
                  <iframe
                    title='preview'
                    srcDoc={previewDoc}
                    sandbox='allow-scripts'
                    className={`h-full bg-white rounded-xl transition-all duration-200 ${
                      previewDevice === "mobile" ? "w-[375px] border-4 border-slate-700" : "w-full"
                    }`}
                  />
                </div>
              )}

              {tab === "xray" && <EngineeringXRay engineeros={engineeros} onJumpToCode={handleJumpToCode} />}
              {tab === "intel" && <IntelligencePanel engineeros={engineeros} onJumpToCode={handleJumpToCode} />}
              {tab === "decisions" && <DecisionsPanel engineeros={engineeros} onApplyAlternative={handleApplyAlternative} />}
              {tab === "learn" && <LearningPanel artifactId={artifact?.id} engineeros={engineeros} onJumpToCode={handleJumpToCode} />}
              {tab === "testdebug" && <TestingDebugPanel activeFile={file} />}

              {tab === "code" && (
                <div className='flex-1 flex flex-col overflow-hidden'>
                  <div className='flex-1 overflow-hidden'>
                    <Suspense
                      fallback={
                        <div className='h-full flex items-center justify-center text-xs text-slate-500'>
                          Loading Monaco Editor...
                        </div>
                      }
                    >
                      <Editor
                        theme='vs-dark'
                        language={detectLanguage(file?.name)}
                        value={file?.content || ""}
                        onChange={(val) => {
                          if (file?.name && typeof val === "string") {
                            dispatch(updateArtifactFile({ fileName: file.name, content: val }))
                          }
                        }}
                        onMount={(editor) => {
                          editorRef.current = editor
                          editor.onDidChangeCursorSelection(() => {
                            const model = editor.getModel()
                            const sel = editor.getSelection()
                            if (model && sel && !sel.isEmpty()) {
                              setSelectedCode(model.getValueInRange(sel))
                              setSelectionStartLine(sel.startLineNumber || 1)
                            } else {
                              setSelectedCode("")
                              setSelectionStartLine(1)
                            }
                          })
                        }}
                        options={{
                          readOnly: false,
                          minimap: { enabled: false },
                          fontSize: 13,
                          fontFamily: "'JetBrains Mono', monospace",
                          wordWrap: "on",
                          automaticLayout: true,
                          scrollBeyondLastLine: false,
                          padding: { top: 14 },
                          lineNumbers: "on"
                        }}
                      />
                    </Suspense>
                  </div>

                  {selectionAnalysis && (
                    <div className='max-h-[52%] overflow-y-auto border-t border-white/[0.1] bg-[#151820] p-3.5 space-y-2.5 text-[11.5px] shrink-0'>
                      <div className='flex items-center justify-between'>
                        <span className='font-semibold text-amber-300 flex items-center gap-1.5'>
                          <SearchCode size={13} />
                          Line-by-Line &amp; Word-by-Word ({selectionAnalysis.fileName})
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectionAnalysis(null)}
                          className='text-slate-400 hover:text-white cursor-pointer'
                        >
                          <X size={13} />
                        </button>
                      </div>

                      {selectionAnalysis.whatIsIt && (
                        <div className='text-slate-200 font-medium'>{selectionAnalysis.whatIsIt}</div>
                      )}

                      {selectionAnalysis.lineByLine?.length > 0 && (
                        <div className='space-y-1.5'>
                          <div className='text-[10.5px] font-semibold uppercase tracking-wider text-cyan-300'>
                            Line-by-Line Explanation
                          </div>
                          {selectionAnalysis.lineByLine.map((item, i) => (
                            <div key={i} className='p-2 rounded-lg bg-[#0e1015] border border-white/[0.07] space-y-1'>
                              <div className='flex items-center gap-2'>
                                <span className='text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.08] text-amber-300 shrink-0'>
                                  L{item.lineNumber}
                                </span>
                                <code className='text-[11px] font-mono text-indigo-300 truncate'>{item.code}</code>
                              </div>
                              <div className='text-[11.5px] text-slate-200 pl-1'>↳ {item.simpleMeaning}</div>
                            </div>
                          ))}
                        </div>
                      )}

                      {selectionAnalysis.wordByWord?.length > 0 && (
                        <div className='space-y-1.5'>
                          <div className='text-[10.5px] font-semibold uppercase tracking-wider text-emerald-300'>
                            Word-by-Word Key Terms
                          </div>
                          <div className='grid grid-cols-1 sm:grid-cols-2 gap-1.5'>
                            {selectionAnalysis.wordByWord.map((w, i) => (
                              <div key={i} className='p-2 rounded-lg bg-white/[0.03] border border-white/[0.07] text-[11px]'>
                                <span className='font-mono font-semibold text-white'>{w.token}: </span>
                                <span className='text-slate-300'>{w.meaning}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {selectionAnalysis.learnMore && (
                        <div className='p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-200 text-[11px]'>
                          <strong>Tip: </strong>{selectionAnalysis.learnMore}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className='hidden lg:flex h-full bg-[#111318] flex-col items-center py-4 gap-3 shrink-0'>
            <button
              className='flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer shrink-0'
              onClick={() => setCollapsed(false)}
            >
              <PanelRightOpen size={16} />
            </button>
            <div
              className='text-[10px] font-medium text-slate-500 tracking-widest uppercase whitespace-nowrap'
              style={{ writingMode: "vertical-lr", transform: "rotate(180deg)" }}
            >
              {artifact?.title}
            </div>
          </div>
        )}
      </>
    )
  }

  const desktopWidth = !hasArtifact ? 430 : collapsed ? 48 : wide ? 680 : 540

  return (
    <>
      <button
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed bottom-24 right-4 z-40 flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white text-black text-xs font-semibold shadow-lg cursor-pointer"
      >
        <LayoutGrid size={13} />
        {hasArtifact ? "Code & Intel" : "Engineering Labs"}
      </button>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileOpen(false)}
              className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.25, ease: "easeInOut" }}
              className="lg:hidden fixed inset-y-0 right-0 z-50 w-[94vw] max-w-[520px] border-l border-white/[0.08] overflow-hidden"
            >
              {renderPanelContent(() => setMobileOpen(false))}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <motion.div
        initial={{ width: 430 }}
        animate={{ width: desktopWidth }}
        transition={{ duration: 0.25, ease: easeInOut }}
        className='hidden lg:flex h-full border border-white/[0.07] rounded-2xl flex-col overflow-hidden shrink-0'
      >
        {renderPanelContent(null)}
      </motion.div>
    </>
  )
}

export default Artifact
