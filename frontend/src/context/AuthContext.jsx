import { createContext, useContext, useEffect, useState } from 'react'
import api, { healthCheck } from '../api/client'
import { isDemoMode, enableDemoMode, disableDemoMode } from '../services/demoService'


const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem('zaiqa_user') || 'null') } catch { return null } })
  const [token, setToken] = useState(() => localStorage.getItem('zaiqa_token') || null)
  const [demoMode, setDemoMode] = useState(() => isDemoMode())
  const [loading, setLoading] = useState(true)
  const [apiAvailable, setApiAvailable] = useState(true)

  useEffect(() => {
    if (localStorage.getItem('zaiqa_token') === 'demo-token' ||
        localStorage.getItem('zaiqa_demo_mode') === '1') {
      localStorage.removeItem('zaiqa_token')
      localStorage.removeItem('zaiqa_user')
      setToken(null)
      setUser(null)
    }
    disableDemoMode()
    setDemoMode(false)
    healthCheck().then((ok) => { setApiAvailable(ok); setLoading(false) })
  }, [])

  function enterDemo() {
    throw new Error('Demo mode is disabled.')
  }
  function exitDemo() { disableDemoMode(); setDemoMode(false) }

  async function login(email, password) {
    try {
      const res = await api.post('/auth/login', { email, password })
      const { user: u, token: t } = res.data.data || {}
      exitDemo()
      localStorage.setItem('zaiqa_token', t); localStorage.setItem('zaiqa_user', JSON.stringify(u))
      setToken(t); setUser(u); return u
    } catch (err) {
      if (!err.response) { throw new Error('Cannot reach the server. Please try again.') }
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
        throw new Error('Cannot reach the server.')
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
