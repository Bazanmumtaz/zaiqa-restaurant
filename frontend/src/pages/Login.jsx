import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'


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


      </div>
    </div>
  )
}
