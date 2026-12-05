import React from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { setUserdata } from '../redux/userSlice'
import SideBar from '../components/SideBar'
import Nav from '../components/Nav'
import ChatArea from '../components/ChatArea'
import Artifact from '../components/Artifact'
import LandingHero from '../components/LandingHero'

function Home() {
    const { userData } = useSelector(state => state.user)
    const dispatch = useDispatch()

    const handleAuthenticated = (data) => {
        if (data?.sessionToken) {
            localStorage.setItem("engineeros_token", data.sessionToken)
        }
        dispatch(setUserdata(data))
    }

    if (!userData) {
        return <LandingHero onAuthenticated={handleAuthenticated} />
    }

    return (
        <div className='h-screen w-full bg-[#07080a] text-slate-100 lg:p-3 overflow-hidden'>
            <div className='h-full w-full flex bg-[#0d0f13] lg:rounded-[22px] lg:border lg:border-white/[0.08] overflow-hidden shadow-2xl'>
                <SideBar />
                <div className='flex-1 flex flex-col min-w-0 h-full overflow-hidden'>
                    <Nav />
                    <div className='flex-1 flex gap-3 p-3 min-h-0 overflow-hidden'>
                        <ChatArea />
                        <Artifact />
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Home
