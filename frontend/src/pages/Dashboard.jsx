import React, { useState, useEffect, useCallback } from 'react'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts'
import { AlertTriangle, CheckCircle, Clock, Eye, TrendingUp, MapPin, Activity } from 'lucide-react'
import StatsCard from '../components/StatsCard'
import UploadWizard from '../components/UploadWizard'
import { CITY } from '../config/city'
import axios from 'axios'

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [impact, setImpact] = useState(null)
  const [uploadResult, setUploadResult] = useState(null)

  const refreshStats = useCallback(() => {
    axios.get('/api/analytics/dashboard').then(r => setStats(r.data)).catch(() => {})
    axios.get('/api/analytics/impact').then(r => setImpact(r.data)).catch(() => {})
  }, [])

  useEffect(() => { refreshStats() }, [refreshStats])

  const handleUploadComplete = (data) => {
    setUploadResult(data)
    refreshStats()
  }

  const s = stats || {
    total_detections: 0, total_potholes: 0, total_cracks: 0,
    high_severity_count: 0, medium_severity_count: 0, low_severity_count: 0,
    pending_repairs: 0, in_progress_repairs: 0, completed_repairs: 0,
    avg_confidence: 0, severity_distribution: [], detection_trend: [], ward_summary: [],
  }

  const sevColors = ['#ef4444', '#f59e0b', '#22c55e']
  const tooltipStyle = { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12 }

  return (
    <div className="space-y-6 page-enter">
      <div className="scroll-reveal page-hero">
        <h1 className="text-xl sm:text-2xl font-bold gradient-text">Dashboard</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          {CITY.municipality} — {CITY.name} Road Health Overview
        </p>
      </div>

      <div className="scroll-reveal">
        <UploadWizard onComplete={handleUploadComplete} />
      </div>

      {uploadResult && (
        <div className="glass-card p-4 sm:p-5 fade-in card-3d" style={{ borderColor: 'rgba(16,185,129,0.3)' }}>
          <div className="flex flex-col sm:flex-row items-start gap-4">
            <img src={uploadResult.annotated_image_url} alt="Annotated" className="w-full sm:w-48 h-40 sm:h-36 object-cover rounded-xl border" style={{ borderColor: 'var(--border)' }} />
            <div>
              <h3 className="font-semibold text-emerald-400 flex items-center gap-2">
                <CheckCircle size={16} /> Detection Complete
              </h3>
              <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>{uploadResult.message}</p>
              <p className="text-xs mt-1 flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}>
                <MapPin size={12} /> {uploadResult.latitude?.toFixed(5)}, {uploadResult.longitude?.toFixed(5)}
              </p>
              <div className="flex gap-2 mt-3 flex-wrap">
                {uploadResult.detections?.map((d, i) => (
                  <span key={i} className={`badge ${d.severity === 'High' ? 'badge-high' : d.severity === 'Medium' ? 'badge-medium' : 'badge-low'}`}>
                    {d.damage_type} — {d.severity} ({(d.confidence * 100).toFixed(0)}%)
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard title="Total Detections" value={s.total_detections} icon={Eye} color="blue" delay={0} />
        <StatsCard title="High Severity" value={s.high_severity_count} icon={AlertTriangle} color="rose" subtitle="Critical" delay={1} />
        <StatsCard title="Pending Repairs" value={s.pending_repairs} icon={Clock} color="amber" delay={2} />
        <StatsCard title="Completed Repairs" value={s.completed_repairs} icon={CheckCircle} color="emerald" delay={3} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 scroll-reveal">
        <div className="glass-card p-5 card-3d interactive-card">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-secondary)' }}>Severity Distribution</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={s.severity_distribution} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4} strokeWidth={0}>
                {s.severity_distribution.map((_, i) => <Cell key={i} fill={sevColors[i]} />)}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-4 mt-2">
            {s.severity_distribution.map((d, i) => (
              <div key={i} className="flex items-center gap-1.5 text-xs">
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: sevColors[i] }} />
                <span style={{ color: 'var(--text-secondary)' }}>{d.name}: {d.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-5 lg:col-span-2 card-3d">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-secondary)' }}>Detection Trend</h3>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={s.detection_trend}>
              <defs>
                <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Area type="monotone" dataKey="count" stroke="#3b82f6" fill="url(#areaGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="glass-card p-5 card-3d">
        <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-secondary)' }}>Ward-wise Summary</h3>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={s.ward_summary}>
            <XAxis dataKey="ward_name" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} angle={-20} textAnchor="end" height={60} />
            <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={tooltipStyle} />
            <Bar dataKey="total" fill="#3b82f6" radius={[6, 6, 0, 0]} />
            <Bar dataKey="high" fill="#ef4444" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {impact && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard title="Detection Time Reduction" value={`${impact.time_reduction_percent}%`} icon={TrendingUp} color="cyan" />
          <StatsCard title="Wards Covered" value={impact.wards_covered} icon={MapPin} color="purple" />
          <StatsCard title="Complaint Reduction" value={`${impact.complaint_dependency_reduction}%`} icon={Activity} color="emerald" />
          <StatsCard title="Repair Rate" value={`${impact.repair_rate_percent}%`} icon={CheckCircle} color="blue" />
        </div>
      )}
    </div>
  )
}
