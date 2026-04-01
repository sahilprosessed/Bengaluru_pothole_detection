import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Lock, User, Eye, EyeOff } from 'lucide-react'
import axios from 'axios'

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
        } finally { setLoading(false) }
    }

    return (
        <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-primary)' }}>
            <div className="absolute inset-0 overflow-hidden">
                <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full opacity-10" style={{ background: 'radial-gradient(circle, #3b82f6, transparent)', filter: 'blur(80px)' }}></div>
                <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full opacity-10" style={{ background: 'radial-gradient(circle, #06b6d4, transparent)', filter: 'blur(80px)' }}></div>
            </div>

            <div className="glass-card p-8 w-full max-w-md relative z-10 fade-in">
                <div className="text-center mb-8">
                    <div className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center text-2xl" style={{ background: 'linear-gradient(135deg, #3b82f6, #06b6d4)' }}>
                        🛣️
                    </div>
                    <h1 className="text-xl font-bold gradient-text">Solapur Pothole Detection</h1>
                    <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Municipal Corporation Smart City Portal</p>
                </div>

                <form onSubmit={handleLogin} className="space-y-4">
                    <div className="relative">
                        <User size={16} className="absolute left-3 top-3" style={{ color: 'var(--text-secondary)' }} />
                        <input type="text" placeholder="Username" value={username} onChange={e => setUsername(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                            style={{ background: 'var(--bg-card)', color: 'var(--text-primary)', border: '1px solid var(--border)' }} />
                    </div>
                    <div className="relative">
                        <Lock size={16} className="absolute left-3 top-3" style={{ color: 'var(--text-secondary)' }} />
                        <input type={showPwd ? 'text' : 'password'} placeholder="Password" value={password} onChange={e => setPassword(e.target.value)}
                            className="w-full pl-10 pr-10 py-2.5 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                            style={{ background: 'var(--bg-card)', color: 'var(--text-primary)', border: '1px solid var(--border)' }} />
                        <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-3" style={{ color: 'var(--text-secondary)' }}>
                            {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                    </div>

                    {error && <p className="text-xs text-red-400 text-center">{error}</p>}

                    <button type="submit" disabled={loading} className="w-full py-2.5 rounded-xl text-sm font-semibold transition-all hover:scale-[1.02] disabled:opacity-50"
                        style={{ background: 'linear-gradient(135deg, #3b82f6, #06b6d4)', color: '#fff' }}>
                        {loading ? 'Signing in...' : 'Sign In'}
                    </button>
                </form>

                <p className="text-xs text-center mt-6" style={{ color: 'var(--text-secondary)' }}>
                    Demo: <code className="px-1.5 py-0.5 rounded" style={{ background: 'var(--bg-card)' }}>admin / admin123</code>
                </p>
            </div>
        </div>
    )
}
