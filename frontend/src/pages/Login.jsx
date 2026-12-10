import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const DEMO_LOGINS = [
  { label: 'Admin (owner / manager)', email: 'admin@demo.pk' },
  { label: 'Staff (kitchen / waiter)', email: 'staff@demo.pk' },
  { label: 'Customer', email: 'customer@demo.pk' },
]

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setError(''); setBusy(true)
    try {
      const u = await login(email.trim(), password)
      navigate(u?.role === 'customer' ? '/' : '/admin')
    } catch (err) { setError(err.message || 'Login failed') }
    finally { setBusy(false) }
  }

  async function demoLogin(email) {
    setError(''); setBusy(true)
    try {
      const u = await login(email, 'Demo1234!')
      navigate(u?.role === 'customer' ? '/' : '/admin')
    } catch (err) { setError(err.message || 'Demo login failed') }
    finally { setBusy(false) }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="brand-mark">Z</div>
        <h1>Welcome back to Zaiqa</h1>
        <p className="fine-print">Log in to order, track your food, or manage the restaurant.</p>
        {error && <div className="error-box">{error}</div>}
        <form onSubmit={submit}>
          <label>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" />
          <label>Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="Your password" />
          <button className="btn btn-primary btn-block" type="submit" disabled={busy} style={{ marginTop: 18 }}>{busy ? 'Logging in…' : 'Log In'}</button>
        </form>
        <p style={{ marginTop: 14 }}>No account? <Link to="/register">Register as a customer</Link></p>
        <div className="demo-logins">
          <strong>Demo logins — password for all: Demo1234!</strong>
          {DEMO_LOGINS.map((d) => (
            <button key={d.email} type="button" onClick={() => demoLogin(d.email)}>{d.label}: {d.email}</button>
          ))}
        </div>
        <p className="fine-print" style={{ marginTop: 12 }}>If the backend is not running, demo logins work in Demo Mode with local sample data.</p>
      </div>
    </div>
  )
}
