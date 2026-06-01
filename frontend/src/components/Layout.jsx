import React, { useRef } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import MobileHeader from './MobileHeader'
import MobileBottomNav from './MobileBottomNav'
import ThemeToggle from './ThemeToggle'
import useScrollReveal from '../hooks/useScrollReveal'

export default function Layout() {
  const mainRef = useRef(null)
  const location = useLocation()
  useScrollReveal(mainRef, [location.pathname])

  return (
    <div className="app-shell flex min-h-screen min-h-[100dvh]" style={{ background: 'var(--bg-primary)' }}>
      <div className="ambient-orb ambient-orb--blue" aria-hidden />
      <div className="ambient-orb ambient-orb--cyan" aria-hidden />

      <Sidebar />
      <div className="flex-1 flex flex-col lg:ml-64 min-w-0 relative z-10">
        <MobileHeader />
        <main ref={mainRef} className="flex-1 page-content overflow-auto relative">
          <div className="hidden lg:block absolute top-4 right-6 z-20">
            <ThemeToggle />
          </div>
          <Outlet />
        </main>
        <MobileBottomNav />
      </div>
    </div>
  )
}
