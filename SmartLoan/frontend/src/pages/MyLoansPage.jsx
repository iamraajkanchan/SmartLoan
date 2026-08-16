import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import api from '../api/axios'

const statusColor = {
  PENDING: { bg: '#fffbeb', text: '#92400e' },
  ACTIVE:  { bg: '#f0fdf4', text: '#065f46' },
  CLOSED:  { bg: '#f8fafc', text: '#475569' },
  REJECTED:{ bg: '#fff1f2', text: '#9f1239' },
  PAID:    { bg: '#f0fdf4', text: '#065f46' },
  OVERDUE: { bg: '#fff1f2', text: '#9f1239' },
}

const s = {
  page: { background: '#f0f4f8', minHeight: '100vh' },
  body: { maxWidth: 900, margin: '0 auto', padding: '28px 20px' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 22, fontWeight: 700 },
  applyBtn: { background: '#1a56db', color: '#fff', border: 'none', borderRadius: 8, padding: '9px 18px', fontSize: 14, fontWeight: 600, cursor: 'pointer' },
  card: { background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 1px 4px rgba(0,0,0,0.07)', marginBottom: 14 },
  cardHead: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  loanTitle: { fontSize: 16, fontWeight: 700 },
  badge: (st) => ({
    background: statusColor[st]?.bg || '#f8fafc',
    color: statusColor[st]?.text || '#475569',
    borderRadius: 20, padding: '3px 11px', fontSize: 12, fontWeight: 600, display: 'inline-block'
  }),
  stats: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, padding: '12px 0', borderTop: '1px solid #f1f5f9', borderBottom: '1px solid #f1f5f9', marginBottom: 12 },
  stat: { textAlign: 'center' },
  statVal: { fontSize: 15, fontWeight: 700, color: '#1a202c' },
  statLabel: { fontSize: 11, color: '#94a3b8', marginTop: 2 },
  emiTable: { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
  th: { textAlign: 'left', padding: '8px 10px', background: '#f8fafc', color: '#64748b', fontSize: 12, fontWeight: 600 },
  td: { padding: '8px 10px', borderBottom: '1px solid #f1f5f9' },
  payBtn: { background: '#10b981', color: '#fff', border: 'none', borderRadius: 6, padding: '4px 12px', fontSize: 12, fontWeight: 600, cursor: 'pointer' },
  empty: { textAlign: 'center', color: '#94a3b8', padding: '48px 0' },
  toggle: { background: 'none', border: '1px solid #e2e8f0', borderRadius: 6, padding: '4px 10px', fontSize: 12, cursor: 'pointer', color: '#64748b' },
  err: { background: '#fff5f5', color: '#c53030', borderRadius: 8, padding: '10px 14px', fontSize: 13, marginBottom: 10 },
}

function LoanCard({ loan, onRepay }) {
  const [expanded, setExpanded] = useState(false)
  const [paying, setPaying] = useState(null)
  const [repayAmt, setRepayAmt] = useState('')
  const [error, setError] = useState('')

  const pendingEmis = loan.emis?.filter(e => e.status !== 'PAID') || []
  const paidCount = loan.emis?.filter(e => e.status === 'PAID').length || 0

  const handlePay = async (emi) => {
    setError('')
    try {
      await api.post(`/api/loans/${loan.id}/repay`, {
        emiId: emi.id,
        amount: parseFloat(repayAmt || emi.amount)
      })
      onRepay()
      setPaying(null)
      setRepayAmt('')
    } catch (err) {
      setError(err.response?.data?.message || 'Payment failed')
    }
  }

  return (
    <div style={s.card}>
      <div style={s.cardHead}>
        <div>
          <div style={s.loanTitle}>Loan #{loan.id} — ₹{loan.amount?.toLocaleString('en-IN')}</div>
          {loan.purpose && <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{loan.purpose}</div>}
        </div>
        <span style={s.badge(loan.status)}>{loan.status}</span>
      </div>

      <div style={s.stats}>
        <div style={s.stat}><div style={s.statVal}>{loan.interestRate}%</div><div style={s.statLabel}>Interest</div></div>
        <div style={s.stat}><div style={s.statVal}>{loan.tenureMonths}mo</div><div style={s.statLabel}>Tenure</div></div>
        <div style={s.stat}><div style={s.statVal}>₹{loan.emiAmount ? parseFloat(loan.emiAmount).toLocaleString('en-IN', {maximumFractionDigits:0}) : '—'}</div><div style={s.statLabel}>EMI/month</div></div>
        <div style={s.stat}><div style={s.statVal}>{paidCount}/{loan.emis?.length || 0}</div><div style={s.statLabel}>EMIs Paid</div></div>
      </div>

      {error && <div style={s.err}>{error}</div>}

      {loan.emis && loan.emis.length > 0 && (
        <>
          <button style={s.toggle} onClick={() => setExpanded(!expanded)}>
            {expanded ? '▲ Hide' : '▼ Show'} EMI Schedule
          </button>
          {expanded && (
            <table style={{ ...s.emiTable, marginTop: 12 }}>
              <thead>
                <tr>
                  <th style={s.th}>#</th>
                  <th style={s.th}>Due Date</th>
                  <th style={s.th}>Amount</th>
                  <th style={s.th}>Status</th>
                  <th style={s.th}>Action</th>
                </tr>
              </thead>
              <tbody>
                {loan.emis.map(emi => (
                  <tr key={emi.id}>
                    <td style={s.td}>{emi.emiNumber}</td>
                    <td style={s.td}>{emi.dueDate}</td>
                    <td style={s.td}>₹{parseFloat(emi.amount).toLocaleString('en-IN', {maximumFractionDigits:2})}</td>
                    <td style={s.td}><span style={s.badge(emi.status)}>{emi.status}</span></td>
                    <td style={s.td}>
                      {emi.status !== 'PAID' && loan.status === 'ACTIVE' && (
                        paying === emi.id ? (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <input style={{ width: 90, padding: '3px 8px', border: '1px solid #e2e8f0', borderRadius: 6, fontSize: 12 }}
                              type="number" placeholder={emi.amount}
                              value={repayAmt} onChange={e => setRepayAmt(e.target.value)} />
                            <button style={s.payBtn} onClick={() => handlePay(emi)}>Pay</button>
                            <button style={{ ...s.payBtn, background: '#94a3b8' }} onClick={() => setPaying(null)}>✕</button>
                          </div>
                        ) : (
                          <button style={s.payBtn} onClick={() => { setPaying(emi.id); setRepayAmt(emi.amount) }}>Pay</button>
                        )
                      )}
                      {emi.status === 'PAID' && <span style={{ color: '#10b981', fontSize: 12 }}>✓ Paid</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </div>
  )
}

export default function MyLoansPage() {
  const [loans, setLoans] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('ALL')

  const loadLoans = () => {
    setLoading(true)
    api.get('/api/loans/mine')
      .then(r => setLoans(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => { loadLoans() }, [])

  const filtered = filter === 'ALL' ? loans : loans.filter(l => l.status === filter)

  const filterBtns = ['ALL', 'PENDING', 'ACTIVE', 'CLOSED', 'REJECTED']

  return (
    <div style={s.page}>
      <Navbar />
      <div style={s.body}>
        <div style={s.header}>
          <div style={s.title}>My Loans</div>
          <Link to="/borrower/apply"><button style={s.applyBtn}>+ Apply New</button></Link>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
          {filterBtns.map(f => (
            <button key={f} onClick={() => setFilter(f)}
              style={{ ...s.toggle, background: filter === f ? '#1a56db' : '#fff', color: filter === f ? '#fff' : '#64748b', borderColor: filter === f ? '#1a56db' : '#e2e8f0' }}>
              {f}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={s.empty}>Loading your loans...</div>
        ) : filtered.length === 0 ? (
          <div style={s.empty}>
            {filter === 'ALL' ? (
              <>No loans yet. <Link to="/borrower/apply" style={{ color: '#1a56db' }}>Apply now →</Link></>
            ) : `No ${filter.toLowerCase()} loans`}
          </div>
        ) : (
          filtered.map(loan => <LoanCard key={loan.id} loan={loan} onRepay={loadLoans} />)
        )}
      </div>
    </div>
  )
}
