import React, { useEffect, useState } from 'react'
import { MapContainer, TileLayer, CircleMarker, useMapEvents } from 'react-leaflet'
import { MapPin, Navigation, Crosshair } from 'lucide-react'
import { CITY, TILE_URLS, isWithinBounds } from '../config/city'
import { useTheme } from '../context/ThemeContext'

function MapClickHandler({ onSelect }) {
  useMapEvents({
    click(e) {
      onSelect({ lat: e.latlng.lat, lng: e.latlng.lng })
    },
  })
  return null
}

export default function LocationPicker({ position, onChange, onLocationReady }) {
  const { isDark } = useTheme()
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  const requestLocation = () => {
    setError('')
    if (!navigator.geolocation) {
      setError('Geolocation is not supported. Tap the map to pin the pothole location.')
      setStatus('manual')
      return
    }
    setStatus('requesting')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude
        const lng = pos.coords.longitude
        if (!isWithinBounds(lat, lng)) {
          setError('GPS location is outside Bangalore. Tap the map to set the correct spot.')
          onChange(CITY.center)
          setStatus('manual')
          return
        }
        onChange([lat, lng])
        setStatus('granted')
        onLocationReady?.([lat, lng], 'gps')
      },
      () => {
        setError('Location access denied. Tap the map to pinpoint the pothole manually.')
        setStatus('manual')
      },
      { enableHighAccuracy: true, timeout: 15000 }
    )
  }

  useEffect(() => {
    requestLocation()
  }, [])

  const pos = position || CITY.center
  const valid = isWithinBounds(pos[0], pos[1])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={requestLocation} className="btn-secondary flex items-center gap-2">
          <Navigation size={16} />
          {status === 'requesting' ? 'Getting location...' : 'Use my location'}
        </button>
        <span className="text-xs flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}>
          <Crosshair size={14} />
          Or tap the map to place the pin
        </span>
      </div>

      {error && (
        <p className="text-xs px-3 py-2 rounded-lg" style={{ background: 'rgba(245,158,11,0.12)', color: '#f59e0b' }}>
          {error}
        </p>
      )}

      <div className="glass-card overflow-hidden card-3d location-map">
        <MapContainer center={pos} zoom={15} style={{ height: '100%', width: '100%' }} scrollWheelZoom>
          <TileLayer url={isDark ? TILE_URLS.dark : TILE_URLS.light} attribution='&copy; CARTO' />
          <MapClickHandler onSelect={({ lat, lng }) => {
            onChange([lat, lng])
            onLocationReady?.([lat, lng], 'manual')
          }} />
          <CircleMarker
            center={pos}
            radius={12}
            fillColor="#3b82f6"
            fillOpacity={0.9}
            color="#fff"
            weight={3}
          />
        </MapContainer>
      </div>

      <div className="flex items-center gap-2 text-sm">
        <MapPin size={16} style={{ color: valid ? '#10b981' : '#ef4444' }} />
        <span style={{ color: 'var(--text-secondary)' }}>
          {pos[0].toFixed(5)}, {pos[1].toFixed(5)}
          {!valid && ' — outside Bangalore bounds'}
        </span>
      </div>
    </div>
  )
}
