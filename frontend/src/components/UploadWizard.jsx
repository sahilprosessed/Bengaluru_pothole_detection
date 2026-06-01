import React, { useState } from 'react'
import axios from 'axios'
import {
  CheckCircle, XCircle, MapPin, Loader2, ArrowRight, ArrowLeft, Camera, ImageIcon, User,
} from 'lucide-react'
import LocationPicker from './LocationPicker'
import CameraCapture from './CameraCapture'
import { isWithinBounds } from '../config/city'

const STEPS = ['Upload', 'Validate', 'Location', 'Details', 'Done']

export default function UploadWizard({ onComplete }) {
  const [step, setStep] = useState(0)
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [validating, setValidating] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [validation, setValidation] = useState(null)
  const [error, setError] = useState('')
  const [position, setPosition] = useState(null)
  const [showCamera, setShowCamera] = useState(false)
  const [reporterName, setReporterName] = useState('')
  const [reporterContact, setReporterContact] = useState('')
  const [note, setNote] = useState('')

  const processFile = (f) => {
    if (!f) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setValidation(null)
    setError('')
    setStep(1)
    validateImage(f)
  }

  const handleFileSelect = (e) => {
    processFile(e.target.files[0])
    e.target.value = ''
  }

  const validateImage = async (f) => {
    setValidating(true)
    setError('')
    const form = new FormData()
    form.append('file', f)
    try {
      const r = await axios.post('/api/upload/validate', form)
      setValidation(r.data)
      if (r.data.valid) {
        setStep(2)
      } else {
        setError(r.data.message)
      }
    } catch (err) {
      const detail = err.response?.data?.detail
      const msg = typeof detail === 'string'
        ? detail
        : err.response?.status === 429
          ? 'Rate limit reached — wait a minute and try again.'
          : 'Validation failed. Please try again.'
      setError(msg)
    } finally {
      setValidating(false)
    }
  }

  const goToDetails = () => {
    if (!position || !isWithinBounds(position[0], position[1])) {
      setError('Set a valid location within Bangalore before continuing.')
      return
    }
    setError('')
    setStep(3)
  }

  const handleSubmit = async () => {
    if (!reporterName.trim() || !reporterContact.trim()) {
      setError('Name and contact are required.')
      return
    }
    if (!file || !position || !isWithinBounds(position[0], position[1])) {
      setError('Set a valid location within Bangalore before submitting.')
      return
    }
    setSubmitting(true)
    setError('')
    const form = new FormData()
    form.append('file', file)
    form.append('latitude', position[0])
    form.append('longitude', position[1])
    form.append('reporter_name', reporterName.trim())
    form.append('reporter_contact', reporterContact.trim())
    form.append('notes', note.trim())
    form.append('image_source', 'Mobile')
    try {
      const r = await axios.post('/api/upload/', form)
      onComplete?.(r.data)
      setStep(4)
    } catch (err) {
      setError(typeof err.response?.data?.detail === 'string'
        ? err.response.data.detail
        : 'Upload failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const reset = () => {
    setStep(0)
    setFile(null)
    setPreview(null)
    setValidation(null)
    setError('')
    setPosition(null)
    setShowCamera(false)
    setReporterName('')
    setReporterContact('')
    setNote('')
  }

  return (
    <>
      {showCamera && (
        <CameraCapture
          onCapture={(f) => {
            setShowCamera(false)
            processFile(f)
          }}
          onClose={() => setShowCamera(false)}
        />
      )}
      <div className="glass-card p-4 sm:p-6 card-3d interactive-card">
        <div className="flex items-center gap-1 sm:gap-2 mb-6 overflow-x-auto pb-1">
          {STEPS.map((label, i) => (
            <React.Fragment key={label}>
              <div className={`step-dot shrink-0 ${i <= step ? 'active' : ''}`} title={label}>
                <span className="text-xs font-bold">{i + 1}</span>
              </div>
              {i < STEPS.length - 1 && <div className={`step-line shrink-0 ${i < step ? 'active' : ''}`} />}
            </React.Fragment>
          ))}
        </div>

        {step === 0 && (
          <div className="text-center py-6 sm:py-8">
            <div className="upload-dropzone float-3d mx-auto mb-4">
              <Camera size={40} style={{ color: 'var(--accent-blue)' }} />
            </div>
            <h3 className="text-lg font-semibold mb-2">Report a Pothole</h3>
            <p className="text-sm mb-6 px-2" style={{ color: 'var(--text-secondary)' }}>
              Upload or capture a clear photo of road damage. Model detection will verify it before you pin the location.
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 px-2">
              <button
                type="button"
                onClick={() => setShowCamera(true)}
                className="btn-primary press-depth inline-flex items-center justify-center gap-2 w-full sm:w-auto"
              >
                <Camera size={18} />
                Take Photo
              </button>
              <label className="btn-secondary press-depth inline-flex items-center justify-center gap-2 cursor-pointer w-full sm:w-auto">
                <ImageIcon size={18} />
                Choose from Gallery
                <input type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />
              </label>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="flex flex-col md:flex-row gap-6">
            {preview && (
              <img src={preview} alt="Preview" className="w-full md:w-48 h-40 sm:h-36 object-cover rounded-xl border" style={{ borderColor: 'var(--border)' }} />
            )}
            <div className="flex-1">
              {validating ? (
                <div className="flex items-center gap-3 py-6 sm:py-8">
                  <Loader2 size={24} className="spin shrink-0" style={{ color: 'var(--accent-blue)' }} />
                  <div>
                    <p className="font-medium">Running model detection...</p>
                    <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Checking for potholes and cracks</p>
                  </div>
                </div>
              ) : error ? (
                <div>
                  <div className="flex items-center gap-2 text-red-400 mb-3">
                    <XCircle size={20} />
                    <span className="font-semibold">No damage detected</span>
                  </div>
                  <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>{error}</p>
                  <button type="button" onClick={reset} className="btn-secondary press-depth w-full sm:w-auto">Try another photo</button>
                </div>
              ) : null}
            </div>
          </div>
        )}

        {step === 2 && validation?.valid && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row items-start gap-4">
              {preview && (
                <img src={preview} alt="Validated" className="w-full sm:w-32 h-32 sm:h-24 object-cover rounded-xl border shrink-0" style={{ borderColor: 'var(--border)' }} />
              )}
              <div>
                <div className="flex items-center gap-2 text-emerald-400 mb-1">
                  <CheckCircle size={18} className="shrink-0" />
                  <span className="font-semibold text-sm sm:text-base">Pothole confirmed ({validation.total_detections} detection(s))</span>
                </div>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  Allow location access to auto-pin, or tap the map to mark the exact spot.
                </p>
              </div>
            </div>

            <LocationPicker
              position={position}
              onChange={setPosition}
              onLocationReady={setPosition}
            />

            {error && <p className="text-sm text-red-400">{error}</p>}

            <div className="flex flex-col-reverse sm:flex-row gap-3">
              <button type="button" onClick={reset} className="btn-secondary press-depth flex items-center justify-center gap-2 w-full sm:w-auto">
                <ArrowLeft size={16} /> Back
              </button>
              <button
                type="button"
                onClick={goToDetails}
                disabled={!position || !isWithinBounds(position[0], position[1])}
                className="btn-primary press-depth flex items-center gap-2 flex-1 justify-center disabled:opacity-50 w-full"
              >
                Continue <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 mb-1">
              <User size={18} style={{ color: 'var(--accent-blue)' }} />
              <h3 className="font-semibold">Your details</h3>
            </div>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Add your contact info so BBMP can follow up on this report.
            </p>

            <div className="space-y-3">
              <div>
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder="Your full name"
                  className="form-input"
                />
              </div>
              <div>
                <label className="form-label">Contact *</label>
                <input
                  type="tel"
                  value={reporterContact}
                  onChange={(e) => setReporterContact(e.target.value)}
                  placeholder="Phone number or email"
                  className="form-input"
                />
              </div>
              <div>
                <label className="form-label">Note</label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Any extra details about this pothole (optional)"
                  rows={3}
                  className="form-input resize-none"
                />
              </div>
            </div>

            {error && <p className="text-sm text-red-400">{error}</p>}

            <div className="flex flex-col-reverse sm:flex-row gap-3">
              <button type="button" onClick={() => { setError(''); setStep(2) }} className="btn-secondary press-depth flex items-center justify-center gap-2 w-full sm:w-auto">
                <ArrowLeft size={16} /> Back
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting || !reporterName.trim() || !reporterContact.trim()}
                className="btn-primary press-depth flex items-center gap-2 flex-1 justify-center disabled:opacity-50 w-full"
              >
                {submitting ? <Loader2 size={16} className="spin" /> : <MapPin size={16} />}
                {submitting ? 'Submitting...' : 'Submit report'}
                {!submitting && <ArrowRight size={16} />}
              </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="text-center py-6">
            <CheckCircle size={48} className="mx-auto mb-4 text-emerald-400" />
            <h3 className="text-lg font-semibold mb-2">Report submitted!</h3>
            <p className="text-sm mb-6 px-2" style={{ color: 'var(--text-secondary)' }}>
              The pothole has been pinned on the Bangalore map for BBMP review.
            </p>
            <button type="button" onClick={reset} className="btn-primary press-depth w-full sm:w-auto">Report another</button>
          </div>
        )}
      </div>
    </>
  )
}
