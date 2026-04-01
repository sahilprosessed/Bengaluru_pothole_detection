import React from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { LayoutDashboard, Map, FileText, Wrench, Brain, LogOut, Upload } from 'lucide-react'

const links = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/map', icon: Map, label: 'Map View' },
    { to: '/reports', icon: FileText, label: 'Reports' },
    { to: '/repairs', icon: Wrench, label: 'Repairs' },
    { to: '/model-analysis', icon: Brain, label: 'Model Analysis' },
]

export default function Sidebar() {
    const location = useLocation()

    return (
        <aside className="w-64 h-screen fixed left-0 top-0 flex flex-col" style={{ background: 'var(--bg-secondary)', borderRight: '1px solid var(--border)' }}>
            {/* Logo */}
            <div className="p-6 border-b" style={{ borderColor: 'var(--border)' }}>
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg" style={{ background: 'linear-gradient(135deg, #3b82f6, #06b6d4)' }}>
                        🛣️
                    </div>
                    <div>
                        <h1 className="text-sm font-bold gradient-text">Solapur Roads</h1>
                        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>AI Pothole Detection</p>
                    </div>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 p-4 space-y-1">
                {links.map(({ to, icon: Icon, label }) => (
                    <NavLink
                        key={to}
                        to={to}
                        end={to === '/'}
                        className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                    >
                        <Icon size={18} />
                        <span>{label}</span>
                    </NavLink>
                ))}
            </nav>

            {/* User section */}
            <div className="p-4 border-t" style={{ borderColor: 'var(--border)' }}>
                <div className="flex items-center gap-3 px-3 py-2">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)' }}>SM</div>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">Solapur MC</p>
                        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Administrator</p>
                    </div>
                </div>
            </div>
        </aside>
    )
}
