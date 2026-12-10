import { createContext, useContext, useEffect, useState } from 'react'
import api, { healthCheck } from '../api/client'
import { isDemoMode, enableDemoMode, disableDemoMode } from '../services/demoService'
import { DEMO_USERS, DEMO_CREDENTIALS } from '../data/demoData'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem('zaiqa_user') || 'null') } catch { return null } })
  const [token, setToken] = useState(() => localStorage.getItem('zaiqa_token') || null)
  const [demoMode, setDemoMode] = useState(() => isDemoMode())
  const [loading, setLoading] = useState(true)
  const [apiAvailable, setApiAvailable] = useState(true)

  useEffect(() => {
    healthCheck().then((ok) => { setApiAvailable(ok); setLoading(false) })
  }, [])

  function enterDemo(u) {
    enableDemoMode()
    setDemoMode(true)
    setUser(u)
    localStorage.setItem('zaiqa_user', JSON.stringify(u))
    localStorage.setItem('zaiqa_token', 'demo-token')
    setToken('demo-token')
  }
  function exitDemo() { disableDemoMode(); setDemoMode(false) }

  async function login(email, password) {
    const demoCred = DEMO_CREDENTIALS.find((c) => c.email === email && c.password === password)
    if (demoCred) {
      const u = DEMO_USERS.find((x) => x.email === email)
      enterDemo(u)
      return u
    }
    try {
      const res = await api.post('/auth/login', { email, password })
      const { user: u, token: t } = res.data.data || {}
      exitDemo()
      localStorage.setItem('zaiqa_token', t); localStorage.setItem('zaiqa_user', JSON.stringify(u))
      setToken(t); setUser(u); return u
    } catch (err) {
      if (!err.response) { throw new Error('Cannot reach the server and these are not demo credentials. Try a demo login below, or start the backend.') }
      throw new Error(err.response?.data?.message || 'Login failed')
    }
  }

  async function register(name, email, password, phone, address) {
    try {
      const res = await api.post('/auth/register', { name, email, password, phone, address })
      const { user: u, token: t } = res.data.data || {}
      exitDemo()
      localStorage.setItem('zaiqa_token', t); localStorage.setItem('zaiqa_user', JSON.stringify(u))
      setToken(t); setUser(u); return u
    } catch (err) {
      if (!err.response) {
        // API down: create a local demo customer so the flow still works
        const u = { id: `demo-${Date.now()}`, name, email, role: 'customer', phone: phone || '', address: address || '' }
        enterDemo(u)
        return u
      }
      throw new Error(err.response?.data?.message || 'Registration failed')
    }
  }

  function logout() {
    localStorage.removeItem('zaiqa_token'); localStorage.removeItem('zaiqa_user')
    exitDemo(); setToken(null); setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, demoMode, apiAvailable, loading, login, register, logout, enterDemo }}>
      {children}
    </AuthContext.Provider>
  )
}
