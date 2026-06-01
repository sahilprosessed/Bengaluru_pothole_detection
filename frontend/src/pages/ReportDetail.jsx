import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, MapPin, Clock, AlertTriangle } from 'lucide-react'
import SeverityBadge from '../components/SeverityBadge'
import axios from 'axios'

export default function ReportDetail() {
    const { id } = useParams()
    const [report, setReport] = useState(null)

    useEffect(() => {
        axios.get(`/api/reports/${id}`).then(r => setReport(r.data)).catch(() => { })
    }, [id])

    if (!report) return <div className="flex items-center justify-center h-64"><div className="text-sm" style={{ color: 'var(--text-secondary)' }}>Loading...</div></div>

    return (
        <div className="space-y-6 max-w-5xl">
            <Link to="/reports" className="flex items-center gap-2 text-sm transition-colors hover:text-blue-400" style={{ color: 'var(--text-secondary)' }}>
                <ArrowLeft size={16} /> Back to Reports
            </Link>

            <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold gradient-text">Report #{report.id}</h1>
                <SeverityBadge severity={report.severity} />
                <SeverityBadge severity={report.repair_status} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Image with bounding box overlay */}
                <div className="glass-card p-4 space-y-3">
                    <h3 className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>Annotated Image (Bounding Boxes)</h3>
                    {report.annotated_image_path ? (
                        <img src={`/annotated/${report.annotated_image_path}`} alt="Annotated damage" className="w-full rounded-xl" style={{ border: '1px solid var(--border)' }} />
                    ) : report.original_image_path ? (
                        <img src={`/uploads/${report.original_image_path}`} alt="Original" className="w-full rounded-xl" style={{ border: '1px solid var(--border)' }} />
                    ) : (
                        <div className="w-full h-64 rounded-xl flex items-center justify-center" style={{ background: 'var(--bg-secondary)' }}>
                            <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>No image available</span>
                        </div>
                    )}
                </div>

                {/* Details */}
                <div className="space-y-4">
                    <div className="glass-card p-5 space-y-4">
                        <h3 className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>Detection Details</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <Detail label="Damage Type" value={report.damage_type} />
                            <Detail label="Severity" value={report.severity} color={report.severity === 'High' ? '#ef4444' : report.severity === 'Medium' ? '#f59e0b' : '#22c55e'} />
                            <Detail label="Confidence" value={`${(report.confidence_score * 100).toFixed(1)}%`} />
                            <Detail label="Priority Score" value={report.priority_score?.toFixed(3)} color={report.priority_score > 2 ? '#ef4444' : '#f59e0b'} />
                            <Detail label="Area (pixels)" value={Math.round(report.area_pixels).toLocaleString()} />
                            <Detail label="Image Source" value={report.image_source} />
                        </div>
                    </div>

                    <div className="glass-card p-5 space-y-4">
                        <h3 className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>Location & Bounding Box</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <Detail label="Latitude" value={report.latitude?.toFixed(4)} icon={MapPin} />
                            <Detail label="Longitude" value={report.longitude?.toFixed(4)} icon={MapPin} />
                            <Detail label="Ward" value={`Ward ${report.ward_id}`} />
                            <Detail label="BBox" value={`${Math.round(report.bbox_width)} × ${Math.round(report.bbox_height)} px`} />
                        </div>
                    </div>

                    <div className="glass-card p-5 space-y-4">
                        <h3 className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>Reporter</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {report.reporter_name && <Detail label="Name" value={report.reporter_name} />}
                            {report.reporter_contact && <Detail label="Contact" value={report.reporter_contact} />}
                            {report.notes && <Detail label="Note" value={report.notes} />}
                        </div>
                    </div>

                    <div className="glass-card p-5 space-y-4">
                        <h3 className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>Repair Info</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <Detail label="Status" value={report.repair_status} />
                            <Detail label="Detected" value={report.detected_at ? new Date(report.detected_at).toLocaleDateString() : '—'} icon={Clock} />
                            {report.repaired_at && <Detail label="Repaired" value={new Date(report.repaired_at).toLocaleDateString()} />}
                        </div>
                    </div>

                    {/* Priority Recommendation */}
                    <div className="glass-card p-5" style={{ borderColor: report.priority_score > 2 ? 'rgba(239,68,68,0.3)' : 'rgba(245,158,11,0.2)' }}>
                        <div className="flex items-center gap-2 mb-2">
                            <AlertTriangle size={16} style={{ color: report.priority_score > 2 ? '#ef4444' : '#f59e0b' }} />
                            <h3 className="text-sm font-semibold" style={{ color: report.priority_score > 2 ? '#ef4444' : '#f59e0b' }}>Priority Recommendation</h3>
                        </div>
                        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                            {report.priority_score > 2.5
                                ? '🔴 URGENT: High-severity damage on a high-traffic road. Schedule immediate repair.'
                                : report.priority_score > 1.5
                                    ? '🟡 MODERATE: Medium priority. Include in next repair cycle within 48 hours.'
                                    : '🟢 LOW: Minor damage. Monitor and schedule in routine maintenance.'}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}

function Detail({ label, value, color, icon: Icon }) {
    return (
        <div>
            <p className="text-xs mb-0.5" style={{ color: 'var(--text-secondary)' }}>{label}</p>
            <p className="text-sm font-semibold flex items-center gap-1" style={{ color: color || 'var(--text-primary)' }}>
                {Icon && <Icon size={12} />} {value || '—'}
            </p>
        </div>
    )
}
