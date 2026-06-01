import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Lock, User, Eye, EyeOff } from 'lucide-react'
import axios from 'axios'
import BrandMark from '../components/BrandMark'
import { BRAND } from '../config/city'

export default function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const r = await axios.post(`/api/auth/login?username=${username}&password=${password}`)
      localStorage.setItem('token', r.data.access_token)
      localStorage.setItem('user', JSON.stringify(r.data.user))
      navigate('/')
    } catch {
      setError('Invalid credentials. Try admin/admin123 or engineer/engineer123')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page min-h-screen min-h-[100dvh] flex items-center justify-center p-4">
      <div className="ambient-orb ambient-orb--blue login-orb" aria-hidden />
      <div className="ambient-orb ambient-orb--cyan login-orb login-orb--2" aria-hidden />
      <div className="ambient-orb ambient-orb--emerald login-orb login-orb--3" aria-hidden />

      <div className="glass-card login-card p-8 w-full max-w-md relative z-10 card-3d scroll-reveal is-visible">
        <div className="text-center mb-8 flex flex-col items-center">
          <BrandMark size="lg" layout="stacked" className="justify-center mb-2" />
          <p className="text-sm mt-3" style={{ color: 'var(--text-secondary)' }}>
            {BRAND.tagline}
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="relative">
            <User size={16} className="absolute left-3 top-3" style={{ color: 'var(--text-secondary)' }} />
            <input
              type="text"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="form-input pl-10 press-depth"
            />
          </div>
          <div className="relative">
            <Lock size={16} className="absolute left-3 top-3" style={{ color: 'var(--text-secondary)' }} />
            <input
              type={showPwd ? 'text' : 'password'}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="form-input pl-10 pr-10 press-depth"
            />
            <button
              type="button"
              onClick={() => setShowPwd(!showPwd)}
              className="absolute right-3 top-3 press-depth rounded-lg p-0.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          {error && <p className="text-xs text-red-400 text-center">{error}</p>}

          <button type="submit" disabled={loading} className="btn-primary w-full press-depth">
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="text-xs text-center mt-6" style={{ color: 'var(--text-secondary)' }}>
          Demo:{' '}
          <code className="px-1.5 py-0.5 rounded press-depth" style={{ background: 'var(--bg-card)' }}>
            admin / admin123
          </code>
        </p>
      </div>
    </div>
  )
}
