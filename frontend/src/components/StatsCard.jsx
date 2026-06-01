import React from 'react'

export default function StatsCard({ title, value, subtitle, icon: Icon, color = 'blue', glowClass = 'glow-blue', delay = 0 }) {
    const colorMap = {
        blue: { bg: 'rgba(59,130,246,0.12)', text: '#60a5fa', border: 'rgba(59,130,246,0.2)' },
        emerald: { bg: 'rgba(16,185,129,0.12)', text: '#34d399', border: 'rgba(16,185,129,0.2)' },
        amber: { bg: 'rgba(245,158,11,0.12)', text: '#fbbf24', border: 'rgba(245,158,11,0.2)' },
        rose: { bg: 'rgba(244,63,94,0.12)', text: '#fb7185', border: 'rgba(244,63,94,0.2)' },
        cyan: { bg: 'rgba(6,182,212,0.12)', text: '#22d3ee', border: 'rgba(6,182,212,0.2)' },
        purple: { bg: 'rgba(139,92,246,0.12)', text: '#a78bfa', border: 'rgba(139,92,246,0.2)' },
    }
    const c = colorMap[color] || colorMap.blue

    return (
        <div className={`glass-card p-5 card-3d scroll-reveal scroll-reveal-delay-${delay} interactive-card`}>
            <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: c.bg, border: `1px solid ${c.border}` }}>
                    {Icon && <Icon size={20} style={{ color: c.text }} />}
                </div>
                {subtitle && <span className="text-xs px-2 py-1 rounded-full" style={{ background: c.bg, color: c.text }}>{subtitle}</span>}
            </div>
            <p className="text-2xl font-bold mt-1" style={{ color: c.text }}>{value}</p>
            <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{title}</p>
        </div>
    )
}
