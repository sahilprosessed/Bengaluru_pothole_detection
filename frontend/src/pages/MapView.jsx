import React, { useEffect, useState } from 'react'
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet'
import axios from 'axios'

const SOLAPUR_CENTER = [17.6599, 75.9064]

const severityColor = { High: '#ef4444', Medium: '#f59e0b', Low: '#22c55e' }

export default function MapView() {
    const [reports, setReports] = useState([])

    useEffect(() => {
        axios.get('/api/reports/?limit=200').then(r => setReports(r.data)).catch(() => { })
    }, [])

    return (
        <div className="space-y-4">
            <div>
                <h1 className="text-2xl font-bold gradient-text">Map View</h1>
                <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Road damage locations across Solapur city</p>
            </div>

            {/* Legend */}
            <div className="glass-card p-4 flex items-center gap-6">
                <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Severity:</span>
                {Object.entries(severityColor).map(([label, color]) => (
                    <div key={label} className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}60` }}></div>
                        <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{label}</span>
                    </div>
                ))}
                <span className="ml-auto text-xs px-3 py-1 rounded-full" style={{ background: 'rgba(59,130,246,0.12)', color: '#60a5fa' }}>
                    {reports.length} damage points
                </span>
            </div>

            {/* Map */}
            <div className="glass-card overflow-hidden" style={{ height: 'calc(100vh - 220px)' }}>
                <MapContainer center={SOLAPUR_CENTER} zoom={13} style={{ height: '100%', width: '100%' }} scrollWheelZoom={true}>
                    <TileLayer
                        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                        attribution='&copy; <a href="https://carto.com/">CARTO</a>'
                    />
                    {reports.map((r) => (
                        r.latitude && r.longitude && (
                            <CircleMarker
                                key={r.id}
                                center={[r.latitude, r.longitude]}
                                radius={8}
                                fillColor={severityColor[r.severity] || '#f59e0b'}
                                fillOpacity={0.8}
                                stroke={true}
                                color={severityColor[r.severity] || '#f59e0b'}
                                weight={2}
                                opacity={0.4}
                            >
                                <Popup>
                                    <div className="text-xs" style={{ minWidth: 180 }}>
                                        <p className="font-bold text-sm mb-1">{r.damage_type}</p>
                                        <p><b>Severity:</b> {r.severity}</p>
                                        <p><b>Confidence:</b> {(r.confidence_score * 100).toFixed(1)}%</p>
                                        <p><b>Priority:</b> {r.priority_score?.toFixed(2)}</p>
                                        <p><b>Status:</b> {r.repair_status}</p>
                                        {r.annotated_image_path && (
                                            <img src={`/annotated/${r.annotated_image_path}`} alt="Annotated" className="mt-2 rounded" style={{ maxWidth: 160 }} />
                                        )}
                                    </div>
                                </Popup>
                            </CircleMarker>
                        )
                    ))}
                </MapContainer>
            </div>
        </div>
    )
}
