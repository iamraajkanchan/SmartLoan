import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import BorrowerDashboard from './pages/BorrowerDashboard'
import AdminDashboard from './pages/AdminDashboard'
import ApplyLoanPage from './pages/ApplyLoanPage'
import MyLoansPage from './pages/MyLoansPage'

function PrivateRoute({ children, role }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (role && user.role !== role) return <Navigate to="/login" replace />
  return children
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/borrower" element={
            <PrivateRoute role="BORROWER"><BorrowerDashboard /></PrivateRoute>
          } />
          <Route path="/borrower/apply" element={
            <PrivateRoute role="BORROWER"><ApplyLoanPage /></PrivateRoute>
          } />
          <Route path="/borrower/loans" element={
            <PrivateRoute role="BORROWER"><MyLoansPage /></PrivateRoute>
          } />
          <Route path="/admin" element={
            <PrivateRoute role="ADMIN"><AdminDashboard /></PrivateRoute>
          } />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
