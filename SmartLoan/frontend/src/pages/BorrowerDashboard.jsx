import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'

const statusColor = {
  PENDING: { bg: '#fffbeb', text: '#92400e', dot: '#f59e0b' },
  ACTIVE:  { bg: '#f0fdf4', text: '#065f46', dot: '#10b981' },
  CLOSED:  { bg: '#f8fafc', text: '#475569', dot: '#94a3b8' },
  REJECTED:{ bg: '#fff1f2', text: '#9f1239', dot: '#f43f5e' },
  OVERDUE: { bg: '#fff1f2', text: '#9f1239', dot: '#f43f5e' },
}

const s = {
  page: { background: '#f0f4f8', minHeight: '100vh' },
  body: { maxWidth: 960, margin: '0 auto', padding: '28px 20px' },
  welcome: { marginBottom: 24 },
  name: { fontSize: 22, fontWeight: 700 },
  sub: { color: '#718096', fontSize: 14, marginTop: 4 },
  cards: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 28 },
  card: { background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 1px 4px rgba(0,0,0,0.07)' },
  cardVal: { fontSize: 26, fontWeight: 700, marginBottom: 4 },
  cardLabel: { fontSize: 13, color: '#718096' },
  section: { background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 1px 4px rgba(0,0,0,0.07)', marginBottom: 20 },
  sectionHead: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: 700 },
  applyBtn: { background: '#1a56db', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 18px', fontSize: 14, fontWeight: 600, cursor: 'pointer' },
  loanRow: { borderBottom: '1px solid #f1f5f9', padding: '12px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  badge: (status) => ({
    display: 'inline-flex', alignItems: 'center', gap: 6,
    background: statusColor[status]?.bg || '#f8fafc',
    color: statusColor[status]?.text || '#475569',
    borderRadius: 20, padding: '3px 10px', fontSize: 12, fontWeight: 600,
  }),
  dot: (status) => ({
    width: 7, height: 7, borderRadius: '50%',
    background: statusColor[status]?.dot || '#94a3b8',
    display: 'inline-block',
  }),
  amt: { fontSize: 15, fontWeight: 700 },
  meta: { fontSize: 12, color: '#94a3b8', marginTop: 2 },
  empty: { textAlign: 'center', color: '#94a3b8', padding: '28px 0', fontSize: 14 },
  loading: { textAlign: 'center', color: '#94a3b8', padding: 40 },
}

export default function BorrowerDashboard() {
  const { user } = useAuth()
  const [loans, setLoans] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/api/loans/mine')
      .then(r => setLoans(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const active = loans.filter(l => l.status === 'ACTIVE').length
  const pending = loans.filter(l => l.status === 'PENDING').length
  const totalBorrowed = loans
    .filter(l => ['ACTIVE','CLOSED'].includes(l.status))
    .reduce((s, l) => s + l.amount, 0)

  const recentLoans = [...loans].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5)

  return (
    <div style={s.page}>
      <Navbar />
      <div style={s.body}>
        <div style={s.welcome}>
          <div style={s.name}>Hello, {user?.email?.split('@')[0]} 👋</div>
          <div style={s.sub}>Here's your loan overview</div>
        </div>

        <div style={s.cards}>
          <div style={s.card}>
            <div style={{...s.cardVal, color: '#1a56db'}}>{loans.length}</div>
            <div style={s.cardLabel}>Total Applications</div>
          </div>
          <div style={s.card}>
            <div style={{...s.cardVal, color: '#10b981'}}>{active}</div>
            <div style={s.cardLabel}>Active Loans</div>
          </div>
          <div style={s.card}>
            <div style={{...s.cardVal, color: '#f59e0b'}}>{pending}</div>
            <div style={s.cardLabel}>Pending Approval</div>
          </div>
          <div style={s.card}>
            <div style={{...s.cardVal, color: '#6366f1'}}>₹{(totalBorrowed/1000).toFixed(0)}K</div>
            <div style={s.cardLabel}>Total Borrowed</div>
          </div>
        </div>

        <div style={s.section}>
          <div style={s.sectionHead}>
            <span style={s.sectionTitle}>Recent Loans</span>
            <div style={{ display: 'flex', gap: 10 }}>
              <Link to="/borrower/loans">
                <button style={{ ...s.applyBtn, background: '#f1f5f9', color: '#1a56db' }}>View All</button>
              </Link>
              <Link to="/borrower/apply">
                <button style={s.applyBtn}>+ Apply Now</button>
              </Link>
            </div>
          </div>

          {loading ? (
            <div style={s.loading}>Loading loans...</div>
          ) : recentLoans.length === 0 ? (
            <div style={s.empty}>
              No loans yet. <Link to="/borrower/apply" style={{ color: '#1a56db' }}>Apply for your first loan →</Link>
            </div>
          ) : (
            recentLoans.map(loan => (
              <div key={loan.id} style={s.loanRow}>
                <div>
                  <div style={s.amt}>₹{loan.amount?.toLocaleString('en-IN')}</div>
                  <div style={s.meta}>{loan.tenureMonths} months @ {loan.interestRate}%
                    {loan.purpose ? ` • ${loan.purpose}` : ''}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={s.badge(loan.status)}>
                    <span style={s.dot(loan.status)}></span>
                    {loan.status}
                  </span>
                  {loan.emiAmount && (
                    <div style={s.meta}>EMI: ₹{loan.emiAmount?.toLocaleString('en-IN', {maximumFractionDigits:0})}/mo</div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
