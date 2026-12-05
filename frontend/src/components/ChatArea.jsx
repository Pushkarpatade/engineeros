import React, { useEffect } from 'react'
import MessageList from './MessageList'
import ChatInput from './ChatInput'
import { useDispatch, useSelector } from 'react-redux'
import getMessages from '../features/getMessages'
import { setArtifacts, setMessages } from '../redux/messageSlice'
import { setSelectedConversation } from '../redux/conversationSlice'
import { Plus, RotateCcw } from 'lucide-react'

function ChatArea() {
  const { selectedConversation } = useSelector(state => state.conversation)
  const { userData } = useSelector(state => state.user)
  const dispatch = useDispatch()

  useEffect(() => {
    const getMesg = async () => {
      if (selectedConversation) {
        if (selectedConversation.title === "New Chat") return
        const data = await getMessages(selectedConversation?._id)
        dispatch(setMessages(Array.isArray(data) ? data : []))
        const latestArtifactMessage = [...(Array.isArray(data) ? data : [])].reverse().find(msg => msg.artifacts && msg.artifacts.length > 0)
        dispatch(setArtifacts(latestArtifactMessage?.artifacts || []))
      }
    }
    getMesg()
  }, [selectedConversation?._id])

  const handleReset = () => {
    dispatch(setSelectedConversation(null))
    dispatch(setMessages([]))
    dispatch(setArtifacts([]))
  }

  const levelLabel = (userData?.experienceLevel || "beginner").toUpperCase()
  const modeLabel = (userData?.engineeringMode || "guided").toUpperCase()

  return (
    <section className='flex-1 flex flex-col min-w-0 h-full bg-[#111318] border border-white/[0.07] rounded-2xl overflow-hidden'>
      {/* Agent Card Header (Reference Image Style) */}
      <div className='px-4 py-3 border-b border-white/[0.07] flex items-center justify-between gap-2 bg-[#13161c] shrink-0'>
        <div className='flex items-center gap-3 min-w-0'>
          <div className='w-8 h-8 rounded-full bg-amber-500 text-black font-bold text-xs flex items-center justify-center shrink-0'>
            EO
          </div>
          <div className='min-w-0'>
            <div className='text-[13px] font-semibold text-white truncate'>
              EngineerOS • Adaptive Engineering Mentor
            </div>
            <div className='flex items-center gap-1.5 text-[11px] text-slate-400'>
              <span className='w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0' />
              <span className='truncate'>Online • {levelLabel} • {modeLabel} Mode</span>
            </div>
          </div>
        </div>

        <div className='flex items-center gap-1.5 shrink-0'>
          <button
            type="button"
            onClick={handleReset}
            className='hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-300 text-[11px] font-medium hover:bg-amber-500/20 transition-colors cursor-pointer'
          >
            <Plus size={12} />
            New Mission
          </button>
          <button
            type="button"
            onClick={handleReset}
            className='px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-slate-300 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer'
          >
            <RotateCcw size={11} />
            Reset
          </button>
        </div>
      </div>

      <MessageList />
      <ChatInput />
    </section>
  )
}

export default ChatArea
