import React from 'react'
import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Map, FileText, Wrench, Brain } from 'lucide-react'

const links = [
  { to: '/', icon: LayoutDashboard, label: 'Home' },
  { to: '/map', icon: Map, label: 'Map' },
  { to: '/reports', icon: FileText, label: 'Reports' },
  { to: '/repairs', icon: Wrench, label: 'Repairs' },
  { to: '/model-analysis', icon: Brain, label: 'Models' },
]

export default function MobileBottomNav() {
  return (
    <nav className="mobile-bottom-nav lg:hidden">
      {links.map(({ to, icon: Icon, label }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) =>
            `mobile-nav-link press-depth ${isActive ? 'active' : ''}`
          }
        >
          <span className="mobile-nav-icon-wrap">
            <Icon size={20} />
          </span>
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
