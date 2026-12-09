import React, { useState } from 'react'
import { ArrowRight, BookOpen, CheckCircle2, Code2, HelpCircle, Layers, Lightbulb, Sparkles, XCircle } from 'lucide-react'
import { useDispatch, useSelector } from 'react-redux'
import api from '../../utils/axios'
import { updateUserProgress } from '../redux/userSlice'
import { setQuizResult } from '../redux/messageSlice'

function LearningPanel({ artifactId, engineeros, onJumpToCode }) {
  const { userData } = useSelector(state => state.user)
  const savedQuiz = useSelector(state => state.message.quizResults?.[artifactId])
  const dispatch = useDispatch()

  const [submitting, setSubmitting] = useState(false)
  const [showDeeper, setShowDeeper] = useState(false)
  const selectedOption = savedQuiz?.selectedOption ?? null
  const submitted = Boolean(savedQuiz?.submitted)
  const checkFeedback = savedQuiz?.checkFeedback || null

  if (!engineeros) {
    return (
      <div className='p-6 text-center text-slate-500 text-xs'>
        Adaptive AELA insights will appear here once code is generated.
      </div>
    )
  }

  const {
    transparency,
    learningCards = [],
    flowDiagram = [],
    concepts = [],
    understandingCheck,
    experienceLevel
  } = engineeros

  const handleSubmitQuiz = async (idx) => {
    if (submitted || submitting || !understandingCheck) return
    const isCorrect = idx === understandingCheck.correctIndex
    dispatch(setQuizResult({
      artifactId,
      result: { selectedOption: idx, submitted: true, checkFeedback: { isCorrect, saving: true } }
    }))
    setSubmitting(true)

    try {
      const { data } = await api.post("/api/auth/understanding-check", {
        conceptSlug: understandingCheck.conceptSlug || concepts[0]?.slug || "general-engineering",
        isCorrect,
        engineeringMode: userData?.engineeringMode || "guided"
      })
      dispatch(updateUserProgress({
        independenceScore: data.independenceScore,
        conceptMastery: data.conceptMastery
      }))
      dispatch(setQuizResult({
        artifactId,
        result: {
          selectedOption: idx,
          submitted: true,
          checkFeedback: {
            isCorrect,
            saving: false,
            status: data.conceptStatus,
            score: data.independenceScore
          }
        }
      }))
    } catch (error) {
      console.error("Quiz submit failed:", error)
      dispatch(setQuizResult({
        artifactId,
        result: { selectedOption: idx, submitted: true, checkFeedback: { isCorrect, saving: false } }
      }))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className='h-full overflow-y-auto p-4 space-y-4 text-slate-200 [scrollbar-width:thin]'>
      {/* Clean Modern Header */}
      <div className='flex items-center justify-between bg-[#161921] border border-white/[0.08] rounded-2xl px-4 py-3 shadow-sm'>
        <div className='flex items-center gap-2.5'>
          <div className='w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center shrink-0'>
            <BookOpen size={15} className='text-emerald-400' />
          </div>
          <div>
            <div className='text-xs font-semibold text-white'>
              Adaptive Learning (AELA)
            </div>
            <div className='text-[11px] text-slate-400'>
              Minimum explanation. Maximum understanding.
            </div>
          </div>
        </div>
        <span className='text-[10px] font-semibold px-2.5 py-1 rounded-full bg-white/[0.06] text-slate-200 border border-white/[0.08]'>
          {(experienceLevel || "beginner").toUpperCase()}
        </span>
      </div>

      {/* Visual Execution Flow Diagram */}
      {flowDiagram.length > 0 && (
        <div className='bg-[#11141c] border border-white/[0.07] rounded-xl p-3.5 space-y-2.5'>
          <div className='text-[10.5px] font-semibold uppercase tracking-wider text-cyan-300'>
            How it works (Visual Flow)
          </div>
          <div className='flex flex-wrap items-center gap-2'>
            {flowDiagram.map((item, idx) => (
              <React.Fragment key={idx}>
                <div className='flex-1 min-w-[95px] px-3 py-2 rounded-xl bg-[#161a24] border border-white/[0.09] text-center'>
                  <div className='text-[11.5px] font-semibold text-white'>{item.step ? `${item.step}. ` : ""}{item.node}</div>
                  {item.detail && <div className='text-[10px] text-slate-400 mt-0.5'>{item.detail}</div>}
                </div>
                {idx < flowDiagram.length - 1 && <ArrowRight size={14} className='text-indigo-400 shrink-0' />}
              </React.Fragment>
            ))}
          </div>
          {transparency?.whereHappened && (
            <div className='px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-200 text-[11px]'>
              ✅ <strong>In your code:</strong> {transparency.whereHappened}
            </div>
          )}
        </div>
      )}

      {/* Key Concepts 3-Column Visual Cards (HTML / CSS / JS) */}
      {learningCards.length > 0 && (
        <div className='space-y-2'>
          <div className='flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-emerald-300'>
            <Layers size={12} />
            Key Concepts (In Simple Words)
          </div>
          <div className='grid grid-cols-1 sm:grid-cols-3 gap-2'>
            {learningCards.map((card, idx) => (
              <div key={idx} className='bg-[#11141c] border border-white/[0.08] rounded-xl p-3 flex flex-col justify-between gap-1.5'>
                <div className='flex items-center justify-between gap-1'>
                  <span className='text-xs font-semibold text-white truncate'>{card.title}</span>
                  {card.file && (
                    <button
                      type="button"
                      onClick={() => onJumpToCode?.(card.file, 1)}
                      className='text-[9.5px] px-1.5 py-0.5 rounded bg-white/[0.08] text-amber-300 cursor-pointer hover:bg-white/[0.15] shrink-0'
                    >
                      {card.file}
                    </button>
                  )}
                </div>
                <p className='text-[11px] text-slate-300 leading-snug'>{card.summary}</p>
                {card.connection && (
                  <p className='text-[10px] text-cyan-300/90'>↳ {card.connection}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7-Point Engineering Transparency Layer */}
      {transparency && (
        <div className='bg-[#11141c] border border-white/[0.07] rounded-xl p-3.5 space-y-2'>
          <div className='flex items-center justify-between'>
            <div className='text-[11px] font-semibold uppercase tracking-wider text-indigo-300'>
              Engineering Transparency
            </div>
            <button
              type="button"
              onClick={() => setShowDeeper(!showDeeper)}
              className='text-[10.5px] text-indigo-400 hover:text-indigo-300 cursor-pointer'
            >
              {showDeeper ? "Show Compact" : "Expand Deeper Details"}
            </button>
          </div>
          <div className='space-y-2 text-[12px] leading-relaxed'>
            {transparency.whatChanged && (
              <div><span className='font-semibold text-white'>What Changed: </span><span className='text-slate-300'>{transparency.whatChanged}</span></div>
            )}
            {transparency.howItWorks && (
              <div><span className='font-semibold text-white'>How It Works: </span><span className='text-slate-300'>{transparency.howItWorks}</span></div>
            )}
            {transparency.keyConcept && (
              <div className='p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-200 text-[11.5px]'>
                <span className='font-semibold'>Key Concept: </span>{transparency.keyConcept}
              </div>
            )}
            {showDeeper && (
              <div className='space-y-2 pt-1 border-t border-white/[0.06]'>
                {transparency.whyChanged && (
                  <div><span className='font-semibold text-white'>Why: </span><span className='text-slate-300'>{transparency.whyChanged}</span></div>
                )}
                {transparency.whereHappened && (
                  <div><span className='font-semibold text-white'>Where: </span><span className='text-cyan-300'>{transparency.whereHappened}</span></div>
                )}
                {transparency.whatCouldBreak && (
                  <div className='p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-200/90 text-[11.5px]'>
                    <span className='font-semibold'>Potential Risks: </span>{transparency.whatCouldBreak}
                  </div>
                )}
                {transparency.howToVerify && (
                  <div className='p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-200/90 text-[11.5px]'>
                    <span className='font-semibold'>How to Verify: </span>{transparency.howToVerify}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Code-Concept Mapper */}
      {concepts.length > 0 && (
        <div className='bg-[#11141c] border border-white/[0.07] rounded-xl p-3.5 space-y-2.5'>
          <div className='flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-300'>
            <Lightbulb size={12} />
            Code-Concept Mapper (Click to Jump)
          </div>
          <div className='space-y-2'>
            {concepts.map((c, idx) => (
              <button
                key={`${c.slug}-${idx}`}
                type="button"
                onClick={() => onJumpToCode?.(c.file, c.startLine)}
                className='w-full text-left p-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.07] transition-all cursor-pointer'
              >
                <div className='flex items-center justify-between gap-2'>
                  <span className='text-xs font-semibold text-white'>{c.name}</span>
                  <span className='inline-flex items-center gap-1 text-[10px] text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded'>
                    <Code2 size={10} />
                    {c.file}:L{c.startLine}
                  </span>
                </div>
                <p className='text-[11.5px] text-slate-300 mt-1 leading-relaxed'>{c.explanation}</p>
                {c.snippet && (
                  <code className='block mt-1.5 text-[10.5px] text-indigo-300 bg-black/40 px-2 py-1 rounded truncate'>
                    {c.snippet}
                  </code>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Quick Understanding Check */}
      {understandingCheck?.question && (
        <div className='bg-[#11141c] border border-emerald-500/25 rounded-xl p-3.5 space-y-2.5'>
          <div className='flex items-center justify-between'>
            <div className='flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300'>
              <HelpCircle size={13} />
              Quick Understanding Check
            </div>
            <span className='text-[10px] text-emerald-400/80 flex items-center gap-1'>
              <Sparkles size={10} /> Boosts Independence Score
            </span>
          </div>
          <p className='text-xs font-medium text-white leading-relaxed'>{understandingCheck.question}</p>
          <div className='space-y-1.5'>
            {understandingCheck.options?.map((opt, idx) => {
              const isSelected = selectedOption === idx
              const isCorrectOption = idx === understandingCheck.correctIndex
              let btnStyle = "bg-white/[0.03] border-white/[0.08] text-slate-300 hover:bg-white/[0.07]"
              if (submitted) {
                if (isCorrectOption) {
                  btnStyle = "bg-emerald-500/15 border-emerald-500/50 text-emerald-200"
                } else if (isSelected) {
                  btnStyle = "bg-red-500/15 border-red-500/50 text-red-200"
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={submitted}
                  onClick={() => handleSubmitQuiz(idx)}
                  className={`w-full text-left px-3 py-2 rounded-lg border text-[11.5px] transition-all flex items-center justify-between gap-2 cursor-pointer disabled:cursor-default ${btnStyle}`}
                >
                  <span>{opt}</span>
                  {submitted && isCorrectOption && <CheckCircle2 size={14} className='text-emerald-400 shrink-0' />}
                  {submitted && isSelected && !isCorrectOption && <XCircle size={14} className='text-red-400 shrink-0' />}
                </button>
              )
            })}
          </div>
          {submitted && (
            <div className={`p-2.5 rounded-lg text-[11.5px] border ${
              checkFeedback?.isCorrect
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-200"
                : "bg-amber-500/10 border-amber-500/30 text-amber-200"
            }`}>
              <div className='font-semibold'>
                {checkFeedback?.isCorrect
                  ? checkFeedback?.saving
                    ? "✅ Spot on! Updating your AELA Learning Memory..."
                    : `✅ Spot on! Concept status: ${checkFeedback?.status || "understood"} • Independence: ${Math.round(checkFeedback?.score ?? userData?.independenceScore ?? 15)}%`
                  : "💡 Close! Review the explanation below:"}
              </div>
              <p className='mt-1 text-slate-300'>{understandingCheck.explanation}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default LearningPanel
