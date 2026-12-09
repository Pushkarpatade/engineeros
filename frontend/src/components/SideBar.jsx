import React, { useEffect, useState } from 'react'
import { Award, Coins, History, LayoutGrid, LogOut, Menu, MessageSquare, Plus, ShieldCheck, Sparkles, X } from "lucide-react"
import { useDispatch, useSelector } from 'react-redux'
import { getConversations } from '../features/getConversations'
import { setConversations, setSelectedConversation } from '../redux/conversationSlice'
import { setArtifacts, setMessages } from '../redux/messageSlice'
import logOut from '../features/logOut'
import { setUserdata } from '../redux/userSlice'
import BillingDrawer from './BillingDrawer'
import LearningProgressModal from './LearningProgressModal'

function SideBar() {
    const dispatch = useDispatch()
    const { conversations, selectedConversation } = useSelector(state => state.conversation)
    const { userData } = useSelector(state => state.user)
    const [historyOpen, setHistoryOpen] = useState(false)
    const [showBilling, setShowBilling] = useState(false)
    const [showProgress, setShowProgress] = useState(false)
    const [mobileOpen, setMobileOpen] = useState(false)

    useEffect(() => {
        if (!userData) return
        const getConv = async () => {
            const data = await getConversations()
            dispatch(setConversations(Array.isArray(data) ? data : []))
        }
        getConv()
    }, [userData?._id, userData?.userId])

    const handleNewChat = () => {
        dispatch(setSelectedConversation(null))
        dispatch(setMessages([]))
        dispatch(setArtifacts([]))
        setHistoryOpen(false)
        setMobileOpen(false)
    }

    const railItems = [
        {
            id: "studio",
            label: "Studio",
            icon: Sparkles,
            active: !historyOpen,
            onClick: () => setHistoryOpen(false)
        },
        {
            id: "history",
            label: "History",
            icon: History,
            active: historyOpen,
            onClick: () => setHistoryOpen(!historyOpen)
        },
        {
            id: "new",
            label: "New",
            icon: Plus,
            active: false,
            onClick: handleNewChat
        },
        {
            id: "labs",
            label: "Labs",
            icon: LayoutGrid,
            active: false,
            onClick: () => {
                dispatch(setArtifacts([]))
                setHistoryOpen(false)
            }
        },
        {
            id: "progress",
            label: "Progress",
            icon: Award,
            active: showProgress,
            onClick: () => setShowProgress(true)
        },
        {
            id: "credits",
            label: "Credits",
            icon: Coins,
            active: false,
            onClick: () => setShowBilling(true)
        }
    ]

    return (
        <>
            {/* Mobile Drawer Trigger */}
            <button
                onClick={() => setMobileOpen(true)}
                className='lg:hidden fixed top-3.5 left-3.5 z-50 flex items-center justify-center w-8 h-8 rounded-lg bg-[#14171f] border border-white/[0.1] text-slate-300 hover:text-white cursor-pointer'
            >
                <Menu size={15} />
            </button>

            {/* Desktop Compact Icon Rail (matching Reference Image) */}
            <aside className='hidden lg:flex flex-col items-center justify-between w-[68px] h-full bg-[#0b0d11] border-r border-white/[0.07] py-4 shrink-0'>
                <div className='flex flex-col items-center gap-5 w-full'>
                    {/* Circular White Brand Mark */}
                    <button
                        type="button"
                        title="EngineerOS 2.0"
                        onClick={handleNewChat}
                        className='w-9 h-9 rounded-full bg-white text-black flex items-center justify-center font-bold text-sm shadow-md hover:scale-105 transition-transform cursor-pointer'
                    >
                        ✦
                    </button>

                    {/* Rail Navigation Icons */}
                    <nav className='flex flex-col items-center gap-2 w-full px-1.5'>
                        {railItems.map((item) => {
                            const Icon = item.icon
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={item.onClick}
                                    className={`w-full flex flex-col items-center justify-center gap-1 py-2 rounded-xl transition-all cursor-pointer ${
                                        item.active
                                            ? "bg-white/[0.08] text-white border border-white/[0.1]"
                                            : "text-slate-500 hover:text-slate-200 hover:bg-white/[0.04] border border-transparent"
                                    }`}
                                >
                                    <Icon size={16} />
                                    <span className='text-[10px] font-medium tracking-tight'>{item.label}</span>
                                </button>
                            )
                        })}
                    </nav>
                </div>

                {/* Bottom Guard & Logout */}
                <div className='flex flex-col items-center gap-2 w-full px-1.5'>
                    <div
                        title="Security Guardrails & Auth Active"
                        className='w-full flex flex-col items-center justify-center gap-1 py-1.5 text-emerald-400/80'
                    >
                        <ShieldCheck size={15} />
                        <span className='text-[9.5px] font-medium'>Guard</span>
                    </div>
                    <button
                        type="button"
                        title="Log Out"
                        onClick={() => {
                            logOut()
                            dispatch(setUserdata(null))
                        }}
                        className='w-full flex flex-col items-center justify-center gap-1 py-2 rounded-xl text-slate-500 hover:text-red-400 hover:bg-white/[0.04] transition-colors cursor-pointer'
                    >
                        <LogOut size={15} />
                        <span className='text-[9.5px] font-medium'>Exit</span>
                    </button>
                </div>
            </aside>

            {/* Slide-Out History Drawer (Desktop & Mobile) */}
            {(historyOpen || mobileOpen) && (
                <>
                    <div
                        onClick={() => { setHistoryOpen(false); setMobileOpen(false) }}
                        className='fixed inset-0 z-40 bg-black/50 backdrop-blur-xs'
                    />
                    <div className='fixed inset-y-0 left-0 lg:left-[78px] z-50 w-[265px] bg-[#0f1117] border-r border-white/[0.08] flex flex-col shadow-2xl'>
                        <div className='flex items-center justify-between px-4 py-3.5 border-b border-white/[0.07]'>
                            <span className='text-xs font-semibold uppercase tracking-wider text-slate-300'>
                                Recent Missions
                            </span>
                            <button
                                onClick={() => { setHistoryOpen(false); setMobileOpen(false) }}
                                className='text-slate-400 hover:text-white cursor-pointer'
                            >
                                <X size={15} />
                            </button>
                        </div>

                        <div className='p-3'>
                            <button
                                onClick={handleNewChat}
                                className='w-full flex items-center justify-center gap-2 py-2 rounded-full bg-white text-black text-xs font-semibold hover:bg-slate-200 transition-colors cursor-pointer'
                            >
                                <Plus size={14} />
                                New Mission
                            </button>
                        </div>

                        <div className='flex-1 overflow-y-auto px-2.5 pb-4 space-y-1'>
                            {conversations?.length === 0 ? (
                                <p className='text-xs text-slate-500 px-3 py-4 text-center'>No saved missions yet.</p>
                            ) : (
                                conversations?.map((conv, i) => {
                                    const isActive = selectedConversation?._id === conv?._id
                                    return (
                                        <button
                                            key={conv?._id || `hist-${i}`}
                                            type="button"
                                            onClick={() => {
                                                dispatch(setSelectedConversation(conv))
                                                setHistoryOpen(false)
                                                setMobileOpen(false)
                                            }}
                                            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                                                isActive
                                                    ? "bg-white/[0.09] text-white border border-white/[0.1]"
                                                    : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-200 border border-transparent"
                                            }`}
                                        >
                                            <MessageSquare size={13} className='shrink-0 text-amber-400' />
                                            <span className='text-xs font-medium truncate'>{conv?.title || "New Chat"}</span>
                                        </button>
                                    )
                                })
                            )}
                        </div>

                        <div className='p-3 border-t border-white/[0.07] flex items-center justify-between'>
                            <div className='text-xs text-slate-300 truncate font-medium'>
                                {userData?.name || "Engineer"}
                            </div>
                            <button
                                onClick={() => {
                                    logOut()
                                    dispatch(setUserdata(null))
                                }}
                                className='text-xs text-red-400 hover:text-red-300 cursor-pointer flex items-center gap-1'
                            >
                                <LogOut size={13} /> Exit
                            </button>
                        </div>
                    </div>
                </>
            )}

            <BillingDrawer open={showBilling} onClose={() => setShowBilling(false)} />
            <LearningProgressModal open={showProgress} onClose={() => setShowProgress(false)} />
        </>
    )
}

export default SideBar
