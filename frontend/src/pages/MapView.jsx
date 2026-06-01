import React, { useEffect, useState } from 'react'
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet'
import axios from 'axios'
import { CITY, TILE_URLS } from '../config/city'
import { useTheme } from '../context/ThemeContext'

const severityColor = { High: '#ef4444', Medium: '#f59e0b', Low: '#22c55e' }

export default function MapView() {
  const [reports, setReports] = useState([])
  const { isDark } = useTheme()

  useEffect(() => {
    axios.get('/api/reports/?limit=200').then(r => setReports(r.data)).catch(() => {})
  }, [])

  return (
    <div className="space-y-4 page-enter">
      <div className="scroll-reveal page-hero">
        <h1 className="text-xl sm:text-2xl font-bold gradient-text">Map View</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Road damage locations across {CITY.name}
        </p>
      </div>

      <div className="glass-card p-3 sm:p-4 flex flex-wrap items-center gap-3 sm:gap-6 card-3d scroll-reveal interactive-card">
        <span className="text-xs font-medium w-full sm:w-auto" style={{ color: 'var(--text-secondary)' }}>Severity:</span>
        {Object.entries(severityColor).map(([label, color]) => (
          <div key={label} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}60` }} />
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{label}</span>
          </div>
        ))}
        <span className="text-xs px-3 py-1 rounded-full sm:ml-auto" style={{ background: 'rgba(59,130,246,0.12)', color: '#60a5fa' }}>
          {reports.length} damage points
        </span>
      </div>

      <div className="glass-card overflow-hidden card-3d map-panel">
        <MapContainer center={CITY.center} zoom={CITY.zoom} style={{ height: '100%', width: '100%' }} scrollWheelZoom>
          <TileLayer
            url={isDark ? TILE_URLS.dark : TILE_URLS.light}
            attribution='&copy; CARTO'
          />
          {reports.map((r) => (
            r.latitude && r.longitude && (
              <CircleMarker
                key={r.id}
                center={[r.latitude, r.longitude]}
                radius={8}
                fillColor={severityColor[r.severity] || '#f59e0b'}
                fillOpacity={0.8}
                stroke
                color={severityColor[r.severity] || '#f59e0b'}
                weight={2}
                opacity={0.4}
              >
                <Popup>
                  <div className="text-xs" style={{ minWidth: 160 }}>
                    <p className="font-bold text-sm mb-1">{r.damage_type}</p>
                    <p><b>Severity:</b> {r.severity}</p>
                    <p><b>Confidence:</b> {(r.confidence_score * 100).toFixed(1)}%</p>
                    <p><b>Priority:</b> {r.priority_score?.toFixed(2)}</p>
                    <p><b>Status:</b> {r.repair_status}</p>
                    {r.annotated_image_path && (
                      <img src={`/annotated/${r.annotated_image_path}`} alt="Annotated" className="mt-2 rounded w-full max-w-[160px]" />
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
