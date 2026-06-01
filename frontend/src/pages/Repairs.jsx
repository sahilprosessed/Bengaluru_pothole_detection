import React, { useState, useEffect } from 'react'
import { Clock, Loader, CheckCircle } from 'lucide-react'
import SeverityBadge from '../components/SeverityBadge'
import axios from 'axios'

const statusConfig = [
    { key: 'Pending', icon: Clock, color: '#f59e0b', bg: 'rgba(245,158,11,0.08)' },
    { key: 'In Progress', icon: Loader, color: '#3b82f6', bg: 'rgba(59,130,246,0.08)' },
    { key: 'Completed', icon: CheckCircle, color: '#22c55e', bg: 'rgba(16,185,129,0.08)' },
]

export default function Repairs() {
    const [queue, setQueue] = useState([])

    useEffect(() => { loadQueue() }, [])

    const loadQueue = () => {
        axios.get('/api/repairs/queue').then(r => setQueue(r.data)).catch(() => { })
    }

    const updateStatus = async (id, newStatus) => {
        try {
            await axios.patch(`/api/repairs/${id}`, { repair_status: newStatus })
            loadQueue()
        } catch (e) { console.error(e) }
    }

    return (
        <div className="space-y-6 page-enter">
            <div className="scroll-reveal page-hero">
                <h1 className="text-xl sm:text-2xl font-bold gradient-text">Repair Tracker</h1>
                <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Track and manage repair status for detected damages</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 scroll-reveal">
                {statusConfig.map(({ key, icon: Icon, color, bg }) => {
                    const column = queue.find(q => q.status === key) || { count: 0, reports: [] }
                    return (
                        <div key={key} className="glass-card flex flex-col">
                            {/* Column Header */}
                            <div className="p-4 flex items-center justify-between border-b" style={{ borderColor: 'var(--border)', background: bg }}>
                                <div className="flex items-center gap-2">
                                    <Icon size={16} style={{ color }} />
                                    <h3 className="text-sm font-semibold" style={{ color }}>{key}</h3>
                                </div>
                                <span className="text-xs px-2 py-0.5 rounded-full font-bold" style={{ background: `${color}20`, color }}>{column.count}</span>
                            </div>

                            {/* Cards */}
                            <div className="p-3 space-y-2 flex-1 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 280px)' }}>
                                {column.reports.map(r => (
                                    <div key={r.id} className="p-3 rounded-xl transition-all hover:scale-[1.02]" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-xs font-mono" style={{ color: 'var(--text-secondary)' }}>#{r.id}</span>
                                            <SeverityBadge severity={r.severity} />
                                        </div>
                                        <p className="text-sm font-medium mb-1">{r.damage_type}</p>
                                        <p className="text-xs mb-2" style={{ color: 'var(--text-secondary)' }}>Ward {r.ward_id} • Priority: {r.priority_score?.toFixed(2)}</p>

                                        {/* Status transition buttons */}
                                        <div className="flex gap-1">
                                            {key === 'Pending' && (
                                                <button onClick={() => updateStatus(r.id, 'In Progress')} className="text-xs px-2 py-1 rounded-lg transition-all hover:scale-105" style={{ background: 'rgba(59,130,246,0.12)', color: '#60a5fa' }}>
                                                    Start Repair
                                                </button>
                                            )}
                                            {key === 'In Progress' && (
                                                <button onClick={() => updateStatus(r.id, 'Completed')} className="text-xs px-2 py-1 rounded-lg transition-all hover:scale-105" style={{ background: 'rgba(16,185,129,0.12)', color: '#34d399' }}>
                                                    Mark Complete
                                                </button>
                                            )}
                                            {key === 'Completed' && r.detected_at && (
                                                <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                                                    ✓ {new Date(r.detected_at).toLocaleDateString()}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                ))}
                                {column.reports.length === 0 && (
                                    <div className="text-center py-8 text-xs" style={{ color: 'var(--text-secondary)' }}>No items</div>
                                )}
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
