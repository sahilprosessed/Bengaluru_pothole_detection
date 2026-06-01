import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, X, SwitchCamera } from 'lucide-react'

export default function CameraCapture({ onCapture, onClose }) {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  const [facingMode, setFacingMode] = useState('environment')

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }, [])

  const startCamera = useCallback(async (facing) => {
    stopStream()
    setError('')
    setReady(false)

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera is not supported in this browser.')
      return
    }

    const attempts = [
      { video: { facingMode: { exact: facing } }, audio: false },
      { video: { facingMode: facing }, audio: false },
      { video: true, audio: false },
    ]

    for (const constraints of attempts) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia(constraints)
        streamRef.current = stream
        const video = videoRef.current
        if (video) {
          video.srcObject = stream
          await video.play()
          setReady(true)
        }
        return
      } catch {
        /* try next constraint set */
      }
    }

    setError('Camera permission denied or no camera found. Allow camera access and try again.')
  }, [stopStream])

  useEffect(() => {
    startCamera(facingMode)
    return stopStream
  }, [facingMode, startCamera, stopStream])

  const handleCapture = () => {
    const video = videoRef.current
    if (!video || !ready) return

    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    ctx.drawImage(video, 0, 0)

    canvas.toBlob(
      (blob) => {
        if (!blob) return
        const file = new File([blob], `pothole-${Date.now()}.jpg`, { type: 'image/jpeg' })
        stopStream()
        onCapture(file)
      },
      'image/jpeg',
      0.92,
    )
  }

  const handleClose = () => {
    stopStream()
    onClose()
  }

  const toggleCamera = () => {
    setFacingMode((f) => (f === 'environment' ? 'user' : 'environment'))
  }

  return (
    <div className="camera-overlay" role="dialog" aria-label="Camera capture">
      <div className="camera-modal glass-card">
        <div className="camera-header">
          <h3 className="text-sm font-semibold">Take Photo</h3>
          <button type="button" onClick={handleClose} className="camera-icon-btn" aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <div className="camera-viewport">
          {!ready && !error && (
            <p className="camera-status">Requesting camera access...</p>
          )}
          {error ? (
            <div className="camera-error">
              <p>{error}</p>
              <button type="button" onClick={() => startCamera(facingMode)} className="btn-secondary mt-3">
                Try again
              </button>
            </div>
          ) : (
            <video
              ref={videoRef}
              playsInline
              muted
              className={`camera-video${facingMode === 'user' ? ' camera-mirror' : ''}`}
            />
          )}
        </div>

        {!error && (
          <div className="camera-controls">
            <button type="button" onClick={toggleCamera} className="camera-icon-btn" aria-label="Switch camera">
              <SwitchCamera size={22} />
            </button>
            <button
              type="button"
              onClick={handleCapture}
              disabled={!ready}
              className="camera-shutter"
              aria-label="Capture photo"
            >
              <Camera size={28} />
            </button>
            <div className="w-10" />
          </div>
        )}
      </div>
    </div>
  )
}
