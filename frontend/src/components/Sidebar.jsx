import React from 'react'
import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Map, FileText, Wrench, Brain } from 'lucide-react'
import BrandMark from './BrandMark'
import { CITY } from '../config/city'

const links = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/map', icon: Map, label: 'Map View' },
  { to: '/reports', icon: FileText, label: 'Reports' },
  { to: '/repairs', icon: Wrench, label: 'Repairs' },
  { to: '/model-analysis', icon: Brain, label: 'Model Analysis' },
]

export default function Sidebar() {
  return (
    <aside
      className="hidden lg:flex w-64 h-screen fixed left-0 top-0 flex-col sidebar-panel z-30"
      style={{ background: 'var(--bg-secondary)', borderRight: '1px solid var(--border)' }}
    >
      <div className="p-5 border-b scroll-reveal is-visible" style={{ borderColor: 'var(--border)' }}>
        <BrandMark size="md" showSubtitle={false} />
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `sidebar-link press-depth ${isActive ? 'active' : ''}`
            }
          >
            <Icon size={18} className="sidebar-link-icon" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t scroll-reveal is-visible" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-3 px-3 py-2 glass-card !p-3 card-3d">
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold brand-avatar">BB</div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{CITY.municipality}</p>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Smart City Portal</p>
          </div>
        </div>
      </div>
    </aside>
  )
}
