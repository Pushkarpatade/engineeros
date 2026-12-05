import React, { useEffect, useRef } from 'react'
import { useSelector } from 'react-redux'
import MessageBubble from './MessageBubble'
import LoadingAnimation from './LoadingAnimation'

function MessageList() {
  const { selectedConversation } = useSelector(state => state.conversation)
  const { messages, isLoading } = useSelector(state => state.message)
  const { userData } = useSelector(state => state.user)
  const bottemRef = useRef(null)

  useEffect(() => {
    requestAnimationFrame(() => {
      bottemRef?.current?.scrollIntoView({
        behavior: "smooth",
        block: "end"
      })
    })
  }, [messages?.length, isLoading])

  return (
    <div className='flex-1 overflow-y-auto px-4 md:px-5 py-4 space-y-4'>
      {messages.length === 0 || !selectedConversation ? (
        <div className="h-full flex flex-col justify-center max-w-xl mx-auto">
          <div className='bg-[#171a22] border border-white/[0.07] rounded-2xl p-5 space-y-3 shadow-lg'>
            <div className='text-[11px] font-medium text-slate-400'>
              EngineerOS • Ready ({(userData?.experienceLevel || "beginner").toUpperCase()})
            </div>
            <h2 className='text-base font-semibold text-white tracking-tight'>
              Build real software while mastering the engineering behind it.
            </h2>
            <p className='text-[13px] text-slate-300 leading-relaxed'>
              Describe an app, UI, API, or bug below. I&apos;ll generate working code alongside its <strong className='text-white'>Engineering X-Ray</strong>, <strong className='text-white'>Developer Insights</strong>, <strong className='text-white'>Decisions</strong>, and <strong className='text-white'>AELA Learning Cards</strong>—all in one screen.
            </p>
            <ul className='text-[12.5px] text-slate-400 space-y-1.5 pt-1'>
              <li>• <strong className='text-slate-200'>Coding + Learning side-by-side:</strong> Zero tab switching.</li>
              <li>• <strong className='text-slate-200'>Understand This Code:</strong> Highlight any block to inspect its internal flow.</li>
              <li>• <strong className='text-slate-200'>Independence Score:</strong> Prove your understanding to level up.</li>
            </ul>
          </div>
        </div>
      ) : (
        <div className='space-y-4'>
          {messages?.map((msg, i) => (
            <div key={msg?._id || `msg-${i}`}>
              <MessageBubble role={msg?.role} content={msg?.content} images={msg.images || []} />
            </div>
          ))}
          {isLoading && <LoadingAnimation />}
        </div>
      )}
      <div ref={bottemRef} />
    </div>
  )
}

export default MessageList
