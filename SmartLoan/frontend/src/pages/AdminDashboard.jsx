import React, { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import api from '../api/axios'

const s = {
  page: { background: '#f0f4f8', minHeight: '100vh' },
  body: { maxWidth: 1100, margin: '0 auto', padding: '28px 20px' },
  title: { fontSize: 22, fontWeight: 700, marginBottom: 6 },
  sub: { color: '#718096', fontSize: 14, marginBottom: 24 },
  grid4: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 24 },
  statCard: (color) => ({ background: '#fff', borderRadius: 12, padding: 18, boxShadow: '0 1px 4px rgba(0,0,0,0.07)', borderLeft: `4px solid ${color}` }),
  statVal: { fontSize: 28, fontWeight: 800, marginBottom: 3 },
  statLabel: { fontSize: 12, color: '#718096' },
  section: { background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 1px 4px rgba(0,0,0,0.07)', marginBottom: 16 },
  sectionHead: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: 700 },
  filters: { display: 'flex', gap: 8 },
  filterBtn: (active) => ({
    padding: '5px 14px', borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: 'pointer',
    border: `1px solid ${active ? '#1a56db' : '#e2e8f0'}`,
    background: active ? '#1a56db' : '#fff',
    color: active ? '#fff' : '#64748b',
  }),
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
  th: { textAlign: 'left', padding: '9px 12px', background: '#f8fafc', color: '#64748b', fontSize: 12, fontWeight: 700 },
  td: { padding: '10px 12px', borderBottom: '1px solid #f1f5f9', verticalAlign: 'middle' },
  badge: (status) => {
    const colors = {
      PENDING:  { bg: '#fffbeb', text: '#92400e' },
      ACTIVE:   { bg: '#f0fdf4', text: '#065f46' },
      CLOSED:   { bg: '#f8fafc', text: '#475569' },
      REJECTED: { bg: '#fff1f2', text: '#9f1239' },
    }
    const c = colors[status] || { bg: '#f8fafc', text: '#475569' }
    return { background: c.bg, color: c.text, borderRadius: 20, padding: '3px 10px', fontSize: 11, fontWeight: 600, display: 'inline-block' }
  },
  approveBtn: { background: '#10b981', color: '#fff', border: 'none', borderRadius: 6, padding: '4px 10px', fontSize: 12, fontWeight: 600, cursor: 'pointer', marginRight: 6 },
  rejectBtn: { background: '#f43f5e', color: '#fff', border: 'none', borderRadius: 6, padding: '4px 10px', fontSize: 12, fontWeight: 600, cursor: 'pointer' },
  triggerBtn: { background: '#6366f1', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer' },
  msg: { fontSize: 12, padding: '6px 10px', borderRadius: 6, marginTop: 6 },
}

export default function AdminDashboard() {
  const [dashboard, setDashboard] = useState(null)
  const [loans, setLoans] = useState([])
  const [filter, setFilter] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [actionMsg, setActionMsg] = useState('')
  const [schedulerMsg, setSchedulerMsg] = useState('')

  const loadData = async () => {
    try {
      const [dashRes, loansRes] = await Promise.all([
        api.get('/api/admin/dashboard'),
        api.get('/api/loans/all'),
      ])
      setDashboard(dashRes.data.data)
      setLoans(loansRes.data.data)
    } catch {}
    setLoading(false)
  }

  useEffect(() => { loadData() }, [])

  const handleApprove = async (loanId) => {
    try {
      await api.put(`/api/loans/${loanId}/approve`)
      setActionMsg(`✅ Loan #${loanId} approved`)
      loadData()
    } catch (e) {
      setActionMsg(`❌ ${e.response?.data?.message || 'Failed'}`)
    }
    setTimeout(() => setActionMsg(''), 3000)
  }

  const handleReject = async (loanId) => {
    if (!window.confirm(`Reject Loan #${loanId}?`)) return
    try {
      await api.put(`/api/loans/${loanId}/reject`)
      setActionMsg(`🚫 Loan #${loanId} rejected`)
      loadData()
    } catch (e) {
      setActionMsg(`❌ ${e.response?.data?.message || 'Failed'}`)
    }
    setTimeout(() => setActionMsg(''), 3000)
  }

  const handleRunScheduler = async () => {
    try {
      await api.post('/api/scheduler/run-emi')
      setSchedulerMsg('✅ EMI scheduler ran successfully')
    } catch {
      setSchedulerMsg('❌ Scheduler failed')
    }
    setTimeout(() => setSchedulerMsg(''), 3000)
  }

  const filtered = filter === 'ALL' ? loans : loans.filter(l => l.status === filter)

  const fmt = (n) => n != null ? `₹${parseFloat(n).toLocaleString('en-IN', {maximumFractionDigits:0})}` : '—'

  return (
    <div style={s.page}>
      <Navbar />
      <div style={s.body}>
        <div style={s.title}>Admin Dashboard</div>
        <div style={s.sub}>Platform overview and loan management</div>

        {!loading && dashboard && (
          <div style={s.grid4}>
            <div style={s.statCard('#1a56db')}>
              <div style={s.statVal}>{dashboard.totalUsers}</div>
              <div style={s.statLabel}>Total Users</div>
            </div>
            <div style={s.statCard('#f59e0b')}>
              <div style={s.statVal}>{dashboard.pendingLoans}</div>
              <div style={s.statLabel}>Pending Loans</div>
            </div>
            <div style={s.statCard('#10b981')}>
              <div style={s.statVal}>{dashboard.activeLoans}</div>
              <div style={s.statLabel}>Active Loans</div>
            </div>
            <div style={s.statCard('#f43f5e')}>
              <div style={s.statVal}>{dashboard.overdueEmis}</div>
              <div style={s.statLabel}>Overdue EMIs</div>
            </div>
            <div style={s.statCard('#6366f1')}>
              <div style={s.statVal}>{fmt(dashboard.totalDisbursed)}</div>
              <div style={s.statLabel}>Total Disbursed</div>
            </div>
            <div style={s.statCard('#0ea5e9')}>
              <div style={s.statVal}>{fmt(dashboard.totalRepaid)}</div>
              <div style={s.statLabel}>Total Repaid</div>
            </div>
          </div>
        )}

        <div style={s.section}>
          <div style={s.sectionHead}>
            <span style={s.sectionTitle}>All Loans</span>
            <div style={s.filters}>
              {['ALL','PENDING','ACTIVE','CLOSED','REJECTED'].map(f => (
                <button key={f} style={s.filterBtn(filter === f)} onClick={() => setFilter(f)}>{f}</button>
              ))}
            </div>
          </div>

          {actionMsg && (
            <div style={{ ...s.msg, background: actionMsg.startsWith('✅') ? '#f0fdf4' : '#fff1f2', color: actionMsg.startsWith('✅') ? '#065f46' : '#9f1239' }}>
              {actionMsg}
            </div>
          )}

          <table style={s.table}>
            <thead>
              <tr>
                <th style={s.th}>ID</th>
                <th style={s.th}>Borrower</th>
                <th style={s.th}>Amount</th>
                <th style={s.th}>Rate</th>
                <th style={s.th}>Tenure</th>
                <th style={s.th}>Purpose</th>
                <th style={s.th}>Status</th>
                <th style={s.th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={8} style={{ ...s.td, textAlign: 'center', color: '#94a3b8', padding: 32 }}>No loans found</td></tr>
              ) : filtered.map(loan => (
                <tr key={loan.id}>
                  <td style={s.td}>#{loan.id}</td>
                  <td style={s.td}>
                    <div style={{ fontWeight: 600 }}>{loan.borrowerName}</div>
                    <div style={{ fontSize: 11, color: '#94a3b8' }}>{loan.borrowerEmail}</div>
                  </td>
                  <td style={s.td} style={{ fontWeight: 700 }}>₹{loan.amount?.toLocaleString('en-IN')}</td>
                  <td style={s.td}>{loan.interestRate}%</td>
                  <td style={s.td}>{loan.tenureMonths}mo</td>
                  <td style={s.td}><span style={{ color: '#64748b', fontSize: 12 }}>{loan.purpose || '—'}</span></td>
                  <td style={s.td}><span style={s.badge(loan.status)}>{loan.status}</span></td>
                  <td style={s.td}>
                    {loan.status === 'PENDING' && (
                      <>
                        <button style={s.approveBtn} onClick={() => handleApprove(loan.id)}>✓ Approve</button>
                        <button style={s.rejectBtn} onClick={() => handleReject(loan.id)}>✕ Reject</button>
                      </>
                    )}
                    {loan.status !== 'PENDING' && <span style={{ color: '#94a3b8', fontSize: 12 }}>—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={s.section}>
          <div style={s.sectionHead}>
            <span style={s.sectionTitle}>🔧 Scheduler Controls</span>
          </div>
          <button style={s.triggerBtn} onClick={handleRunScheduler}>Run EMI Scheduler Now</button>
          {schedulerMsg && <div style={{ ...s.msg, background: schedulerMsg.startsWith('✅') ? '#f0fdf4' : '#fff1f2', color: schedulerMsg.startsWith('✅') ? '#065f46' : '#9f1239' }}>{schedulerMsg}</div>}
          <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 8 }}>Manually triggers the daily EMI reminder and overdue check (normally runs at 8 AM).</p>
        </div>
      </div>
    </div>
  )
}
