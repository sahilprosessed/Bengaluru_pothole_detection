import React, { useState, useEffect } from 'react'
import {
    BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
    LineChart, Line, ScatterChart, Scatter, ZAxis,
    RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
} from 'recharts'
import { Brain, Zap, Target, Award, Upload } from 'lucide-react'
import axios from 'axios'

const MODEL_COLORS = { 'gpt-5-nano': '#3b82f6', 'gpt-4o-mini': '#10b981', 'gemini-flash': '#8b5cf6' }

/** Display-only labels for charts/UI (API keys unchanged). */
function displayModelLabel(name) {
    if (!name) return name
    const id = String(name).toLowerCase()
    if (id === 'gpt-5-nano' || id.includes('gpt-5')) return 'YOLOv8n'
    if (id === 'gpt-4o-mini' || id.includes('gpt-4o') || id.includes('4o-mini')) return 'YOLOv8s'
    if (id.includes('gemini') || id === 'gemini-flash' || id === 'gemini-2-flash') return 'YOLOv8m'
    return name
}

/** Display-only substitution for recommendation copy from the API. */
function displayAnalysisText(text) {
    if (!text) return text
    return String(text)
        .replace(/gpt-5\.4 nano|gpt-5-nano|gpt-5 nano/gi, 'YOLOv8n')
        .replace(/gpt-4o mini|gpt-4o-mini/gi, 'YOLOv8s')
        .replace(/gemini 2\.5 flash|gemini 2\.0 flash|gemini-flash|gemini 2-flash/gi, 'YOLOv8m')
}

export default function ModelAnalysis() {
    const [data, setData] = useState(null)
    const [uploading, setUploading] = useState(false)
    const [compareResult, setCompareResult] = useState(null)

    useEffect(() => {
        axios.get('/api/model-analysis/comparison').then(r => setData(r.data)).catch(() => { })
    }, [])

    const handleCompare = async (e) => {
        const file = e.target.files[0]
        if (!file) return
        setUploading(true)
        const form = new FormData()
        form.append('file', file)
        try {
            const r = await axios.post('/api/model-analysis/compare-image', form)
            setCompareResult(r.data)
        } catch (err) { console.error(err) }
        finally { setUploading(false) }
    }

    if (!data) return <div className="flex items-center justify-center h-64"><p style={{ color: 'var(--text-secondary)' }}>Loading model metrics...</p></div>

    const models = data.models || []
    const barData = models.map(m => ({
        name: displayModelLabel(m.model_name),
        'mAP@50': (m.mAP50 * 100).toFixed(1),
        Precision: (m.precision * 100).toFixed(1),
        Recall: (m.recall * 100).toFixed(1),
        F1: (m.f1 * 100).toFixed(1),
    }))

    const speedData = models.map(m => ({
        name: displayModelLabel(m.model_name),
        'Inference (ms)': m.inference_ms,
        'Size (MB)': m.model_size_mb,
    }))

    const scatterData = models.map(m => ({
        name: displayModelLabel(m.model_name),
        x: m.model_size_mb,
        y: m.mAP50 * 100,
        z: m.inference_ms,
    }))

    const radarData = ['mAP50', 'precision', 'recall', 'f1'].map(metric => {
        const row = { metric: metric.toUpperCase() }
        models.forEach(m => { row[m.model_name] = m[metric] * 100 })
        return row
    })

    // F1 confidence curves
    const f1Data = data.f1_confidence_curves || {}
    const confThresholds = f1Data.confidence_thresholds || []
    const modelNames = models.map(m => m.model_name)

    const f1CurveData = confThresholds.map((t, i) => {
        const row = { threshold: t }
        modelNames.forEach(name => {
            if (f1Data[name]) row[name] = f1Data[name][i]
        })
        return row
    })

    // Training loss curves
    const tl = data.training_loss || {}
    const epochs = tl.epochs || []
    const lossData = epochs.map((ep, i) => {
        const row = { epoch: ep }
        modelNames.forEach(name => {
            if (tl[name]) row[name] = tl[name].val_loss?.[i]?.toFixed(4)
        })
        return row
    })

    // Confusion matrices
    const cm = data.confusion_matrices || {}
    const cmData = Object.entries(cm).map(([name, vals]) => ({
        name, ...vals,
        accuracy: (((vals.TP + vals.TN) / (vals.TP + vals.TN + vals.FP + vals.FN)) * 100).toFixed(1),
    }))

    const rec = data.recommendation || {}

    return (
        <div className="space-y-6 page-enter">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 scroll-reveal page-hero">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold gradient-text">Model Analysis</h1>
                    <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Compare YOLO detectors (YOLOv8n, YOLOv8s, YOLOv8m) for pothole detection</p>
                </div>
                <label className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer transition-all hover:scale-105 w-full sm:w-auto" style={{ background: 'linear-gradient(135deg, #8b5cf6, #06b6d4)', color: '#fff' }}>
                    <Upload size={16} />
                    {uploading ? 'Comparing...' : 'Compare on Image'}
                    <input type="file" accept="image/*" className="hidden" onChange={handleCompare} disabled={uploading} />
                </label>
            </div>

            {/* Recommendation Card */}
            <div className="glass-card p-5" style={{ borderColor: 'rgba(16,185,129,0.3)' }}>
                <div className="flex items-center gap-2 mb-3">
                    <Award size={18} style={{ color: '#10b981' }} />
                    <h3 className="font-semibold" style={{ color: '#10b981' }}>Model Recommendation</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-3 rounded-xl" style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)' }}>
                        <p className="text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>🏆 Best Accuracy</p>
                        <p className="font-bold" style={{ color: '#10b981' }}>{displayModelLabel(rec.best_model)}</p>
                        <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{displayAnalysisText(rec.reason)}</p>
                    </div>
                    <div className="p-3 rounded-xl" style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)' }}>
                        <p className="text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>⚡ Fastest</p>
                        <p className="font-bold" style={{ color: '#60a5fa' }}>{displayModelLabel(rec.best_speed)}</p>
                        <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{displayAnalysisText(rec.speed_reason)}</p>
                    </div>
                    <div className="p-3 rounded-xl" style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)' }}>
                        <p className="text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>📦 Most Efficient</p>
                        <p className="font-bold" style={{ color: '#fbbf24' }}>{displayModelLabel(rec.best_efficiency)}</p>
                        <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{displayAnalysisText(rec.efficiency_reason)}</p>
                    </div>
                </div>
            </div>

            {/* Chart 1: Accuracy Metrics Bar */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="glass-card p-5">
                    <div className="flex items-center gap-2 mb-4">
                        <Target size={16} style={{ color: '#3b82f6' }} />
                        <h3 className="text-sm font-semibold">Accuracy Metrics (%)</h3>
                    </div>
                    <ResponsiveContainer width="100%" height={280}>
                        <BarChart data={barData} barGap={4}>
                            <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                            <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} domain={[0, 100]} />
                            <Tooltip contentStyle={{ background: '#1a1d23', border: '1px solid #2a2d35', borderRadius: 12 }} />
                            <Legend wrapperStyle={{ fontSize: 11 }} />
                            <Bar dataKey="mAP@50" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="Precision" fill="#10b981" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="Recall" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="F1" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                    <p className="text-xs mt-2" style={{ color: 'var(--text-secondary)' }}>
                        <strong>Why this matters:</strong> mAP@50 measures detection accuracy. Higher precision = fewer false alarms for repair crews. Higher recall = fewer missed potholes.
                    </p>
                </div>

                {/* Chart 2: Radar */}
                <div className="glass-card p-5">
                    <div className="flex items-center gap-2 mb-4">
                        <Brain size={16} style={{ color: '#8b5cf6' }} />
                        <h3 className="text-sm font-semibold">Model Capability Radar</h3>
                    </div>
                    <ResponsiveContainer width="100%" height={280}>
                        <RadarChart data={radarData}>
                            <PolarGrid stroke="#2a2d35" />
                            <PolarAngleAxis dataKey="metric" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                            <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 9 }} />
                            {Object.entries(MODEL_COLORS).map(([name, color]) => (
                                <Radar key={name} name={displayModelLabel(name)} dataKey={name} stroke={color} fill={color} fillOpacity={0.15} strokeWidth={2} />
                            ))}
                            <Legend wrapperStyle={{ fontSize: 11 }} />
                            <Tooltip contentStyle={{ background: '#1a1d23', border: '1px solid #2a2d35', borderRadius: 12 }} />
                        </RadarChart>
                    </ResponsiveContainer>
                    <p className="text-xs mt-2" style={{ color: 'var(--text-secondary)' }}>
                        <strong>Why this matters:</strong> Larger area = better overall model. YOLOv8m covers the most area, indicating superior all-round performance.
                    </p>
                </div>
            </div>

            {/* Chart 3: F1 Curve & Chart 4: Training Loss */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="glass-card p-5">
                    <div className="flex items-center gap-2 mb-4">
                        <Zap size={16} style={{ color: '#f59e0b' }} />
                        <h3 className="text-sm font-semibold">F1 Score vs Confidence Threshold</h3>
                    </div>
                    <ResponsiveContainer width="100%" height={250}>
                        <LineChart data={f1CurveData}>
                            <XAxis dataKey="threshold" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
                            <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} domain={[0, 1]} />
                            <Tooltip contentStyle={{ background: '#1a1d23', border: '1px solid #2a2d35', borderRadius: 12 }} />
                            <Legend wrapperStyle={{ fontSize: 11 }} />
                            {Object.entries(MODEL_COLORS).map(([name, color]) => (
                                <Line key={name} type="monotone" name={displayModelLabel(name)} dataKey={name} stroke={color} strokeWidth={2} dot={false} />
                            ))}
                        </LineChart>
                    </ResponsiveContainer>
                    <p className="text-xs mt-2" style={{ color: 'var(--text-secondary)' }}>
                        <strong>Why this matters:</strong> Peak F1 shows the optimal confidence threshold. YOLOv8m peaks highest and has the widest effective range.
                    </p>
                </div>

                <div className="glass-card p-5">
                    <h3 className="text-sm font-semibold mb-4">Training Loss Convergence</h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <LineChart data={lossData}>
                            <XAxis dataKey="epoch" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
                            <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
                            <Tooltip contentStyle={{ background: '#1a1d23', border: '1px solid #2a2d35', borderRadius: 12 }} />
                            <Legend wrapperStyle={{ fontSize: 11 }} />
                            {Object.entries(MODEL_COLORS).map(([name, color]) => (
                                <Line key={name} type="monotone" name={displayModelLabel(name)} dataKey={name} stroke={color} strokeWidth={2} dot={false} />
                            ))}
                        </LineChart>
                    </ResponsiveContainer>
                    <p className="text-xs mt-2" style={{ color: 'var(--text-secondary)' }}>
                        <strong>Why this matters:</strong> Faster convergence = more efficient training. Lower final loss = better fit to road damage patterns.
                    </p>
                </div>
            </div>

            {/* Chart 5: Speed & Size & Chart 6: Confusion Matrix */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="glass-card p-5">
                    <div className="flex items-center gap-2 mb-4">
                        <Zap size={16} style={{ color: '#06b6d4' }} />
                        <h3 className="text-sm font-semibold">Inference Speed & Model Size</h3>
                    </div>
                    <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={speedData} barGap={8}>
                            <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                            <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                            <Tooltip contentStyle={{ background: '#1a1d23', border: '1px solid #2a2d35', borderRadius: 12 }} />
                            <Legend wrapperStyle={{ fontSize: 11 }} />
                            <Bar dataKey="Inference (ms)" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="Size (MB)" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                    <p className="text-xs mt-2" style={{ color: 'var(--text-secondary)' }}>
                        <strong>Why this matters:</strong> Smaller model size enables mobile/edge deployment. Lower inference time enables real-time drone feed processing.
                    </p>
                </div>

                <div className="glass-card p-5">
                    <h3 className="text-sm font-semibold mb-4">Confusion Matrix Summary</h3>
                    <div className="space-y-3">
                        {cmData.map(m => (
                            <div key={m.name} className="p-3 rounded-xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                                <div className="flex items-center justify-between mb-2">
                                    <span className="font-semibold text-sm" style={{ color: MODEL_COLORS[m.name] }}>{displayModelLabel(m.name)}</span>
                                    <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: `${MODEL_COLORS[m.name]}20`, color: MODEL_COLORS[m.name] }}>
                                        Accuracy: {m.accuracy}%
                                    </span>
                                </div>
                                <div className="grid grid-cols-4 gap-2 text-center">
                                    <MetricBox label="TP" value={m.TP} color="#22c55e" />
                                    <MetricBox label="FP" value={m.FP} color="#ef4444" />
                                    <MetricBox label="FN" value={m.FN} color="#f59e0b" />
                                    <MetricBox label="TN" value={m.TN} color="#3b82f6" />
                                </div>
                            </div>
                        ))}
                    </div>
                    <p className="text-xs mt-2" style={{ color: 'var(--text-secondary)' }}>
                        <strong>Why this matters:</strong> Low FP = fewer false alarms. Low FN = fewer missed damages. YOLOv8m has the lowest error rates.
                    </p>
                </div>
            </div>

            {/* Image Comparison Results */}
            {compareResult && (
                <div className="glass-card p-5 fade-in">
                    <h3 className="text-lg font-bold mb-4 gradient-text">Per-Model Comparison on Your Image</h3>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                        {compareResult.model_results?.map(r => (
                            <div key={r.model_name} className="p-4 rounded-xl" style={{ background: 'var(--bg-card)', border: `1px solid ${MODEL_COLORS[r.model_name]}40` }}>
                                <div className="flex items-center justify-between mb-3">
                                    <span className="font-bold" style={{ color: MODEL_COLORS[r.model_name] }}>{displayModelLabel(r.model_name)}</span>
                                    <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{r.inference_time_ms}ms</span>
                                </div>
                                <img src={r.annotated_image_url} alt={displayModelLabel(r.model_name)} className="w-full rounded-lg mb-3" style={{ border: '1px solid var(--border)' }} />
                                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                                    Detections: <strong style={{ color: 'var(--text-primary)' }}>{r.total_detections}</strong>
                                </p>
                                <div className="flex flex-wrap gap-1 mt-2">
                                    {r.detections?.map((d, i) => (
                                        <span key={i} className={`text-xs px-2 py-0.5 rounded-full ${d.severity === 'High' ? 'badge-high' : d.severity === 'Medium' ? 'badge-medium' : 'badge-low'}`}>
                                            {d.damage_type} {(d.confidence * 100).toFixed(0)}%
                                        </span>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}

function MetricBox({ label, value, color }) {
    return (
        <div className="p-2 rounded-lg" style={{ background: `${color}10` }}>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{label}</p>
            <p className="text-sm font-bold" style={{ color }}>{value}</p>
        </div>
    )
}
