import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'

const s = {
  page: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0f4f8' },
  card: { background: '#fff', borderRadius: 12, padding: 40, width: 400, boxShadow: '0 4px 24px rgba(0,0,0,0.1)' },
  title: { fontSize: 24, fontWeight: 700, marginBottom: 6 },
  sub: { color: '#718096', fontSize: 14, marginBottom: 24 },
  label: { display: 'block', fontSize: 13, fontWeight: 600, color: '#4a5568', marginBottom: 5 },
  input: { width: '100%', padding: '10px 14px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, outline: 'none' },
  select: { width: '100%', padding: '10px 14px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, background: '#fff' },
  btn: { width: '100%', padding: '12px', background: '#1a56db', color: '#fff', border: 'none', borderRadius: 8, fontSize: 15, fontWeight: 600, cursor: 'pointer' },
  err: { background: '#fff5f5', color: '#c53030', borderRadius: 8, padding: '10px 14px', fontSize: 13, marginBottom: 14 },
  link: { color: '#1a56db', fontWeight: 600 },
  footer: { textAlign: 'center', marginTop: 18, fontSize: 13, color: '#718096' },
  group: { marginBottom: 16 },
  roles: { display: 'flex', gap: 12 },
  roleCard: (active) => ({
    flex: 1, padding: '12px', border: `2px solid ${active ? '#1a56db' : '#e2e8f0'}`,
    borderRadius: 8, cursor: 'pointer', textAlign: 'center', background: active ? '#ebf5ff' : '#fff',
    transition: 'all 0.2s',
  }),
  roleLabel: { fontSize: 13, fontWeight: 600, display: 'block' },
  roleDesc: { fontSize: 11, color: '#718096', marginTop: 2 },
}

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'BORROWER' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await api.post('/api/auth/register', form)
      const { token, refreshToken, role, email } = res.data.data
      login({ email, role }, token, refreshToken)
      navigate(role === 'ADMIN' ? '/admin' : '/borrower')
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={s.page}>
      <div style={s.card}>
        <h1 style={s.title}>Create Account</h1>
        <p style={s.sub}>Join SmartLoan to get started</p>
        {error && <div style={s.err}>{error}</div>}
        <form onSubmit={handleSubmit}>
          <div style={s.group}>
            <label style={s.label}>Full Name</label>
            <input style={s.input} value={form.name} onChange={e => setForm({...form, name: e.target.value})}
              placeholder="Rahul Sharma" required />
          </div>
          <div style={s.group}>
            <label style={s.label}>Email Address</label>
            <input style={s.input} type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})}
              placeholder="rahul@example.com" required />
          </div>
          <div style={s.group}>
            <label style={s.label}>Password (min 8 characters)</label>
            <input style={s.input} type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})}
              placeholder="••••••••" minLength={8} required />
          </div>
          <div style={s.group}>
            <label style={s.label}>I want to</label>
            <div style={s.roles}>
              <div style={s.roleCard(form.role === 'BORROWER')} onClick={() => setForm({...form, role: 'BORROWER'})}>
                <span style={s.roleLabel}>🏦 Borrow</span>
                <span style={s.roleDesc}>Apply for loans</span>
              </div>
              <div style={s.roleCard(form.role === 'LENDER')} onClick={() => setForm({...form, role: 'LENDER'})}>
                <span style={s.roleLabel}>💼 Lend</span>
                <span style={s.roleDesc}>Fund loans</span>
              </div>
            </div>
          </div>
          <button style={s.btn} type="submit" disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>
        <div style={s.footer}>
          Already have an account? <Link to="/login" style={s.link}>Sign in</Link>
        </div>
      </div>
    </div>
  )
}
