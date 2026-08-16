import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import api from '../api/axios'

const s = {
  page: { background: '#f0f4f8', minHeight: '100vh' },
  body: { maxWidth: 700, margin: '0 auto', padding: '28px 20px' },
  title: { fontSize: 22, fontWeight: 700, marginBottom: 4 },
  sub: { color: '#718096', fontSize: 14, marginBottom: 24 },
  grid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 },
  card: { background: '#fff', borderRadius: 12, padding: 24, boxShadow: '0 1px 4px rgba(0,0,0,0.07)', marginBottom: 16 },
  label: { display: 'block', fontSize: 13, fontWeight: 600, color: '#4a5568', marginBottom: 6 },
  input: { width: '100%', padding: '10px 14px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, outline: 'none' },
  textarea: { width: '100%', padding: '10px 14px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, resize: 'vertical', outline: 'none', fontFamily: 'inherit' },
  group: { marginBottom: 16 },
  preview: { background: '#ebf5ff', borderRadius: 12, padding: 20, marginBottom: 16 },
  previewTitle: { fontWeight: 700, fontSize: 15, marginBottom: 12, color: '#1e40af' },
  previewRow: { display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 14 },
  previewVal: { fontWeight: 700, color: '#1e40af' },
  btn: { width: '100%', padding: '13px', background: '#1a56db', color: '#fff', border: 'none', borderRadius: 8, fontSize: 15, fontWeight: 600, cursor: 'pointer' },
  btnDisabled: { opacity: 0.6, cursor: 'not-allowed' },
  success: { background: '#f0fdf4', borderRadius: 12, padding: 24, textAlign: 'center', marginBottom: 16 },
  successIcon: { fontSize: 40, marginBottom: 8 },
  err: { background: '#fff5f5', color: '#c53030', borderRadius: 8, padding: '10px 14px', fontSize: 13, marginBottom: 14 },
}

function calcEmi(amount, rate, months) {
  if (!amount || !rate || !months) return null
  const p = parseFloat(amount)
  const r = parseFloat(rate) / 1200
  const n = parseInt(months)
  if (r === 0) return (p / n).toFixed(2)
  const pow = Math.pow(1 + r, n)
  return ((p * r * pow) / (pow - 1)).toFixed(2)
}

export default function ApplyLoanPage() {
  const [form, setForm] = useState({ amount: '', interestRate: '', tenureMonths: '', purpose: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(null)
  const navigate = useNavigate()

  const emi = calcEmi(form.amount, form.interestRate, form.tenureMonths)
  const total = emi && form.tenureMonths ? (parseFloat(emi) * parseInt(form.tenureMonths)).toFixed(2) : null
  const interest = total && form.amount ? (parseFloat(total) - parseFloat(form.amount)).toFixed(2) : null

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await api.post('/api/loans/apply', {
        amount: parseFloat(form.amount),
        interestRate: parseFloat(form.interestRate),
        tenureMonths: parseInt(form.tenureMonths),
        purpose: form.purpose || null,
      })
      setSuccess(res.data.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit loan application.')
    } finally {
      setLoading(false)
    }
  }

  if (success) return (
    <div style={s.page}>
      <Navbar />
      <div style={s.body}>
        <div style={s.success}>
          <div style={s.successIcon}>✅</div>
          <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Application Submitted!</h2>
          <p style={{ color: '#047857', marginBottom: 16 }}>
            Loan #{success.id} for ₹{success.amount?.toLocaleString('en-IN')} is now pending review.
          </p>
          <button style={s.btn} onClick={() => navigate('/borrower/loans')}>View My Loans</button>
        </div>
      </div>
    </div>
  )

  return (
    <div style={s.page}>
      <Navbar />
      <div style={s.body}>
        <div style={s.title}>Apply for a Loan</div>
        <div style={s.sub}>Fill in the details below and we'll review your application</div>

        {error && <div style={s.err}>{error}</div>}

        <form onSubmit={handleSubmit}>
          <div style={s.card}>
            <div style={s.grid}>
              <div style={s.group}>
                <label style={s.label}>Loan Amount (₹)</label>
                <input style={s.input} type="number" min="1000" max="10000000" step="1000"
                  value={form.amount} onChange={e => setForm({...form, amount: e.target.value})}
                  placeholder="e.g. 100000" required />
              </div>
              <div style={s.group}>
                <label style={s.label}>Annual Interest Rate (%)</label>
                <input style={s.input} type="number" min="1" max="36" step="0.1"
                  value={form.interestRate} onChange={e => setForm({...form, interestRate: e.target.value})}
                  placeholder="e.g. 12.5" required />
              </div>
            </div>
            <div style={s.group}>
              <label style={s.label}>Tenure: {form.tenureMonths ? `${form.tenureMonths} months` : '—'}</label>
              <input style={{ ...s.input, padding: '4px 0', border: 'none', accentColor: '#1a56db' }}
                type="range" min="1" max="360"
                value={form.tenureMonths || 12}
                onChange={e => setForm({...form, tenureMonths: e.target.value})} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
                <span>1 month</span><span>360 months</span>
              </div>
            </div>
            <div style={s.group}>
              <label style={s.label}>Purpose (optional)</label>
              <textarea style={s.textarea} rows={2}
                value={form.purpose} onChange={e => setForm({...form, purpose: e.target.value})}
                placeholder="e.g. Home renovation, education, medical..." />
            </div>
          </div>

          {emi && (
            <div style={s.preview}>
              <div style={s.previewTitle}>📊 EMI Preview</div>
              <div style={s.previewRow}>
                <span>Monthly EMI</span>
                <span style={s.previewVal}>₹{parseFloat(emi).toLocaleString('en-IN', {maximumFractionDigits:2})}</span>
              </div>
              <div style={s.previewRow}>
                <span>Total Interest</span>
                <span style={s.previewVal}>₹{parseFloat(interest).toLocaleString('en-IN', {maximumFractionDigits:2})}</span>
              </div>
              <div style={s.previewRow}>
                <span>Total Payable</span>
                <span style={s.previewVal}>₹{parseFloat(total).toLocaleString('en-IN', {maximumFractionDigits:2})}</span>
              </div>
            </div>
          )}

          <button style={{ ...s.btn, ...(loading ? s.btnDisabled : {}) }} type="submit" disabled={loading}>
            {loading ? 'Submitting...' : 'Submit Application'}
          </button>
        </form>
      </div>
    </div>
  )
}
