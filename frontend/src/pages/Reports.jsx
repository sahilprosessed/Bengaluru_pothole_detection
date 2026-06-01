import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Eye, Download } from 'lucide-react'
import SeverityBadge from '../components/SeverityBadge'
import axios from 'axios'

export default function Reports() {
    const [reports, setReports] = useState([])
    const [wardFilter, setWardFilter] = useState('')
    const [severityFilter, setSeverityFilter] = useState('')
    const [statusFilter, setStatusFilter] = useState('')

    useEffect(() => {
        let url = '/api/reports/?limit=100'
        if (wardFilter) url += `&ward_id=${wardFilter}`
        if (severityFilter) url += `&severity=${severityFilter}`
        if (statusFilter) url += `&repair_status=${statusFilter}`
        axios.get(url).then(r => setReports(r.data)).catch(() => { })
    }, [wardFilter, severityFilter, statusFilter])

    return (
        <div className="space-y-4 page-enter">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 scroll-reveal page-hero">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold gradient-text">Damage Reports</h1>
                    <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>{reports.length} reports found</p>
                </div>
                <div className="flex gap-2">
                    <a href="/api/export/csv" className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium transition-all hover:scale-105" style={{ background: 'rgba(16,185,129,0.12)', color: '#34d399', border: '1px solid rgba(16,185,129,0.2)' }}>
                        <Download size={14} /> CSV
                    </a>
                    <a href="/api/export/pdf" className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium transition-all hover:scale-105" style={{ background: 'rgba(59,130,246,0.12)', color: '#60a5fa', border: '1px solid rgba(59,130,246,0.2)' }}>
                        <Download size={14} /> PDF
                    </a>
                </div>
            </div>

            {/* Filters */}
            <div className="glass-card p-4 flex gap-3 flex-wrap">
                <select value={wardFilter} onChange={e => setWardFilter(e.target.value)} className="px-3 py-2 rounded-lg text-xs" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)', border: '1px solid var(--border)' }}>
                    <option value="">All Wards</option>
                    {[...Array(10)].map((_, i) => <option key={i} value={i + 1}>Ward {i + 1}</option>)}
                </select>
                <select value={severityFilter} onChange={e => setSeverityFilter(e.target.value)} className="px-3 py-2 rounded-lg text-xs" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)', border: '1px solid var(--border)' }}>
                    <option value="">All Severities</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                </select>
                <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="px-3 py-2 rounded-lg text-xs" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)', border: '1px solid var(--border)' }}>
                    <option value="">All Status</option>
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                </select>
            </div>

            {/* Table */}
            <div className="glass-card overflow-hidden">
                <div className="table-scroll">
                <table className="w-full text-sm">
                    <thead>
                        <tr style={{ background: 'rgba(59,130,246,0.08)' }}>
                            <th className="text-left px-5 py-3 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>ID</th>
                            <th className="text-left px-5 py-3 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Type</th>
                            <th className="text-left px-5 py-3 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Severity</th>
                            <th className="text-left px-5 py-3 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Confidence</th>
                            <th className="text-left px-5 py-3 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Priority</th>
                            <th className="text-left px-5 py-3 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Ward</th>
                            <th className="text-left px-5 py-3 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Status</th>
                            <th className="text-left px-5 py-3 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {reports.map(r => (
                            <tr key={r.id} className="border-t transition-colors hover:bg-white/[0.02]" style={{ borderColor: 'var(--border)' }}>
                                <td className="px-5 py-3 font-mono text-xs">#{r.id}</td>
                                <td className="px-5 py-3">{r.damage_type}</td>
                                <td className="px-5 py-3"><SeverityBadge severity={r.severity} /></td>
                                <td className="px-5 py-3">{(r.confidence_score * 100).toFixed(1)}%</td>
                                <td className="px-5 py-3 font-semibold" style={{ color: r.priority_score > 2 ? '#ef4444' : r.priority_score > 1 ? '#f59e0b' : '#22c55e' }}>{r.priority_score?.toFixed(2)}</td>
                                <td className="px-5 py-3">Ward {r.ward_id}</td>
                                <td className="px-5 py-3"><SeverityBadge severity={r.repair_status} /></td>
                                <td className="px-5 py-3">
                                    <Link to={`/reports/${r.id}`} className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg transition-all hover:scale-105" style={{ background: 'rgba(59,130,246,0.12)', color: '#60a5fa' }}>
                                        <Eye size={12} /> View
                                    </Link>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                </div>
                {reports.length === 0 && (
                    <div className="text-center py-12" style={{ color: 'var(--text-secondary)' }}>
                        <p className="text-sm">No reports found. Upload an image to detect road damage.</p>
                    </div>
                )}
            </div>
        </div>
    )
}
