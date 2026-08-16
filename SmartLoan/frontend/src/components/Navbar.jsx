import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const s = {
  nav: {
    background: '#1a56db',
    color: '#fff',
    padding: '0 24px',
    height: 60,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
  },
  brand: { fontWeight: 700, fontSize: 20, letterSpacing: 0.5 },
  links: { display: 'flex', gap: 20, alignItems: 'center' },
  link: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 14,
    fontWeight: 500,
    padding: '6px 10px',
    borderRadius: 6,
    transition: 'background 0.2s',
  },
  btn: {
    background: 'rgba(255,255,255,0.15)',
    border: 'none',
    color: '#fff',
    padding: '6px 14px',
    borderRadius: 6,
    fontSize: 14,
    fontWeight: 500,
    cursor: 'pointer',
  },
  user: { fontSize: 13, opacity: 0.8 },
}

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <nav style={s.nav}>
      <span style={s.brand}>💰 SmartLoan</span>
      <div style={s.links}>
        {user?.role === 'BORROWER' && (
          <>
            <Link to="/borrower" style={s.link}>Dashboard</Link>
            <Link to="/borrower/loans" style={s.link}>My Loans</Link>
            <Link to="/borrower/apply" style={s.link}>Apply</Link>
          </>
        )}
        {user?.role === 'ADMIN' && (
          <Link to="/admin" style={s.link}>Admin Dashboard</Link>
        )}
        {user && (
          <>
            <span style={s.user}>{user.email}</span>
            <button style={s.btn} onClick={handleLogout}>Logout</button>
          </>
        )}
      </div>
    </nav>
  )
}
