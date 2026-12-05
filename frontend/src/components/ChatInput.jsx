import { Code2, FileText, Globe, HelpCircle, ImageIcon, Lightbulb, MessageSquare, Mic, MicOff, Paperclip, Presentation, Send, Sparkles, X, Zap } from 'lucide-react'
import React, { useEffect, useRef, useState } from 'react'
import sendMessage from '../features/sendMessage'
import { useDispatch, useSelector } from 'react-redux'
import { addMessage, setArtifacts, setIsLoading, setMessages } from '../redux/messageSlice'
import { createConversation } from '../features/createConversation'
import { addConversation, setConvTitle, setSelectedConversation } from '../redux/conversationSlice'
import { updateConversation } from '../features/updateConversation'

function ChatInput() {
  const [value, setValue] = useState("")
  const [selectedAgent, setSelectedAgent] = useState("Auto")
  const { selectedConversation } = useSelector(state => state.conversation)
  const { isLoading } = useSelector(state => state.message)
  const { userData } = useSelector(state => state.user)
  const [selectedFile, setSelectedFile] = useState(null)
  const [listening, setListening] = useState(false)
  const recognitionRef = useRef(null)
  const fileRef = useRef(null)
  const dispatch = useDispatch()

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) return

    const recognition = new SpeechRecognition()
    recognition.lang = "en-US"
    recognition.interimResults = true
    recognition.continuous = true

    recognition.onresult = (event) => {
      let transcript = ""
      for (let index = event.resultIndex; index < event.results.length; index++) {
        transcript += event.results[index][0].transcript
      }
      setValue(transcript)
    }

    recognition.onend = () => setListening(false)
    recognitionRef.current = recognition
  }, [])

  const submitPrompt = async (promptOverride = null, agentOverride = null) => {
    const promptText = (promptOverride ?? value).trim()
    if (!promptText || isLoading) return

    const agentToUse = (agentOverride || selectedAgent).toLowerCase()
    dispatch(setIsLoading(true))

    let conversation = selectedConversation
    if (!conversation) {
      dispatch(setMessages([]))
      const conv = await createConversation()
      dispatch(setSelectedConversation(conv))
      dispatch(addConversation(conv))
      conversation = conv
    }

    if (conversation?.title === "New Chat") {
      await updateConversation({ id: conversation?._id, title: promptText })
      dispatch(setConvTitle({ conversationId: conversation?._id, title: promptText.slice(0, 40) }))
    }

    const formData = new FormData()
    formData.append("prompt", promptText)
    formData.append("conversationId", conversation?._id)
    formData.append("agent", agentToUse)
    formData.append("experienceLevel", userData?.experienceLevel || "beginner")
    formData.append("engineeringMode", userData?.engineeringMode || "guided")
    if (selectedFile) {
      formData.append("file", selectedFile)
    }

    dispatch(addMessage({ role: "user", content: promptText }))
    if (promptOverride === null) setValue("")

    const data = await sendMessage(formData)
    dispatch(setIsLoading(false))
    setSelectedFile(null)

    if (!data) {
      dispatch(addMessage({
        role: "assistant",
        content: "⚠️ Failed to reach the EngineerOS backend. Please check your connection or credits."
      }))
      return
    }
    dispatch(setArtifacts(data.artifacts || []))
    dispatch(addMessage({ role: "assistant", content: data?.answer || "", images: data?.images || [] }))
  }

  useEffect(() => {
    const onPrefill = (e) => {
      if (typeof e?.detail === "string") setValue(e.detail)
    }
    const onDirectSend = (e) => {
      const detail = e?.detail
      if (typeof detail === "string") {
        submitPrompt(detail, "coding")
      } else if (detail?.prompt) {
        submitPrompt(detail.prompt, detail.agent || "coding")
      }
    }
    window.addEventListener("engineeros:prefill-prompt", onPrefill)
    window.addEventListener("engineeros:send-prompt", onDirectSend)
    return () => {
      window.removeEventListener("engineeros:prefill-prompt", onPrefill)
      window.removeEventListener("engineeros:send-prompt", onDirectSend)
    }
  })

  const toggleMic = () => {
    if (!recognitionRef.current) {
      alert("Speech recognition is not supported in this browser.")
      return
    }
    if (listening) {
      recognitionRef.current.stop()
      setListening(false)
    } else {
      recognitionRef.current.start()
      setListening(true)
    }
  }

  const agents = [
    { id: "auto", icon: Zap, label: "Auto" },
    { id: "coding", icon: Code2, label: "Coding" },
    { id: "chat", icon: MessageSquare, label: "Chat" },
    { id: "search", icon: Globe, label: "Search" },
    { id: "pdf", icon: FileText, label: "PDF" },
    { id: "ppt", icon: Presentation, label: "PPT" },
    { id: "vision", icon: ImageIcon, label: "Vision" }
  ]

  const quickChips = [
    { label: "Build Portfolio", icon: Sparkles, prompt: "Build a clean, responsive developer portfolio page in HTML, CSS, and JS", agent: "coding" },
    { label: "Pomodoro Timer", icon: Lightbulb, prompt: "Build a dark Pomodoro timer card with start, pause, and reset", agent: "coding" },
    { label: "Why this design?", icon: HelpCircle, prompt: "Explain the architecture and key engineering trade-offs behind this code.", agent: "chat" }
  ]

  return (
    <div className='w-full px-4 pb-3.5 pt-2 bg-[#111318] border-t border-white/[0.06] space-y-2.5 shrink-0'>
      {/* Quick Action Suggestion Chips + Agent Selector Row */}
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div className='flex flex-wrap items-center gap-1.5'>
          {quickChips.map((chip) => {
            const Icon = chip.icon
            return (
              <button
                key={chip.label}
                type="button"
                onClick={() => submitPrompt(chip.prompt, chip.agent)}
                className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#181b22] hover:bg-white/[0.09] border border-white/[0.08] text-[11px] font-medium text-slate-300 hover:text-white transition-colors cursor-pointer'
              >
                <Icon size={11} className='text-amber-400' />
                {chip.label}
              </button>
            )
          })}
        </div>

        <div className='flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
          {agents.map((agent) => {
            const isActive = selectedAgent === agent.label
            const Icon = agent.icon
            return (
              <button
                key={agent.id}
                type="button"
                onClick={() => setSelectedAgent(agent.label)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all cursor-pointer shrink-0 ${
                  isActive
                    ? "bg-white text-black border-white"
                    : "bg-transparent text-slate-400 border-white/[0.07] hover:bg-white/[0.05] hover:text-slate-200"
                }`}
              >
                <Icon size={11} />
                {agent.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Selected File Attachment Preview */}
      {selectedFile && (
        <div className='inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#181b22] px-3 py-1.5'>
          {selectedFile?.type === "application/pdf"
            ? <FileText size={15} className="text-red-400" />
            : selectedFile.type.startsWith("image/") && (
              <img src={URL.createObjectURL(selectedFile)} alt="attachment" className="h-8 w-8 rounded-lg object-cover" />
            )}
          <div className='text-xs text-slate-200'>{selectedFile?.name}</div>
          <button
            type="button"
            onClick={() => { setSelectedFile(null); if (fileRef.current) fileRef.current.value = "" }}
            className='text-slate-400 hover:text-white cursor-pointer'
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* Pill-Shaped Chat Bar + Crisp White Send Button (Reference Image Style) */}
      <div className='flex items-center gap-2 bg-[#161921] border border-white/[0.09] focus-within:border-white/[0.22] rounded-full pl-2.5 pr-1.5 py-1.5 transition-colors'>
        <input
          type="file"
          accept='.pdf,image/*'
          hidden
          ref={fileRef}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) setSelectedFile(file)
          }}
        />
        <button
          type="button"
          title="Attach PDF or Image"
          onClick={() => fileRef.current?.click()}
          className='flex items-center justify-center w-8 h-8 rounded-full text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer shrink-0'
        >
          <Paperclip size={15} />
        </button>
        <button
          type="button"
          title="Voice Prompt"
          onClick={toggleMic}
          className={`flex items-center justify-center w-8 h-8 rounded-full cursor-pointer shrink-0 ${
            listening ? "bg-red-500 text-white" : "text-slate-400 hover:text-white hover:bg-white/[0.06]"
          }`}
        >
          {listening ? <Mic size={15} /> : <MicOff size={15} />}
        </button>

        <input
          type="text"
          placeholder={`Message EngineerOS (${selectedAgent}) — e.g. "Build an expense tracker card"`}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault()
              submitPrompt()
            }
          }}
          className='flex-1 bg-transparent outline-none text-[13px] text-slate-100 placeholder:text-slate-500 min-w-0'
        />

        <button
          type="button"
          disabled={!value.trim() || isLoading}
          onClick={() => submitPrompt()}
          className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-all shrink-0 ${
            value.trim() && !isLoading
              ? "bg-white text-black hover:bg-slate-200 cursor-pointer shadow"
              : "bg-white/[0.08] text-slate-500 cursor-not-allowed"
          }`}
        >
          <span>Send</span>
          <Send size={12} />
        </button>
      </div>
    </div>
  )
}

export default ChatInput
