// Real-time context: live socket when logged in with a real backend token,
// clearly-labelled simulated live feed in Demo Mode, offline otherwise.
// Pages keep their REST fetch as the initial load; socket events patch state.
// Notifications (bell) and the dashboard activity feed are built from the
// `notification` events the server emits alongside each domain event.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { connectSocket, disconnectSocket } from './socket'
import * as demo from '../services/demoService'

const RealtimeContext = createContext(null)
export const useRealtime = () => useContext(RealtimeContext)

const DOMAIN_EVENTS = [
  'order:created', 'order:updated',
  'reservation:created', 'reservation:updated',
  'table:created', 'table:updated', 'table:deleted',
  'dashboard:updated', 'notification',
]
const SIM_INTERVAL_MS = 25000

export function RealtimeProvider({ children }) {
  const { user, token, demoMode } = useAuth()
  const [status, setStatus] = useState('offline') // 'live' | 'simulated' | 'offline'
  const [notifications, setNotifications] = useState([])
  const handlersRef = useRef(new Map())

  const dispatch = useCallback((event, payload) => {
    const set = handlersRef.current.get(event)
    if (set) [...set].forEach((fn) => { try { fn(payload) } catch (e) { console.error('[realtime] handler error', e) } })
    if (event === 'notification' && payload) {
      setNotifications((prev) => [{ ...payload, read: false }, ...prev].slice(0, 30))
    }
  }, [])

  const subscribe = useCallback((event, fn) => {
    if (!handlersRef.current.has(event)) handlersRef.current.set(event, new Set())
    handlersRef.current.get(event).add(fn)
    return () => { handlersRef.current.get(event)?.delete(fn) }
  }, [])

  // Live socket mode (real backend + real JWT).
  useEffect(() => {
    if (demoMode || !token || token === 'demo-token' || !user) {
      setStatus(demoMode && user ? 'simulated' : 'offline')
      return undefined
    }
    const socket = connectSocket(token)
    const onConnect = () => setStatus('live')
    const onDisconnect = () => setStatus('offline')
    socket.on('connect', onConnect)
    socket.on('disconnect', onDisconnect)
    if (socket.connected) setStatus('live')
    const forwarders = DOMAIN_EVENTS.map((event) => {
      const fn = (payload) => dispatch(event, payload)
      socket.on(event, fn)
      return [event, fn]
    })
    return () => {
      forwarders.forEach(([event, fn]) => socket.off(event, fn))
      socket.off('connect', onConnect)
      socket.off('disconnect', onDisconnect)
      disconnectSocket()
    }
  }, [token, demoMode, user, dispatch]) // eslint-disable-line react-hooks/exhaustive-deps

  // Simulated live mode (Demo Mode): every ~25s advance one real seeded order
  // one workflow step in the local demo store and dispatch the same events
  // the server would send — every payload is flagged simulated: true and the
  // UI labels it "Simulated live". Never presented as real server data.
  useEffect(() => {
    if (!demoMode || !user) return undefined
    setStatus('simulated')
    const tick = () => {
      try {
        const s = demo.getState()
        const live = s.orders.filter((o) => ['pending', 'confirmed', 'preparing', 'ready'].includes(o.status))
        if (!live.length) return
        const order = live[Math.floor(Math.random() * live.length)]
        const candidates = (demo.ORDER_TRANSITIONS[order.status] || []).filter((st) => st !== 'cancelled')
        let updated = null
        for (const next of candidates) {
          try { updated = demo.advanceOrderStatus(order.id, next, user); break } catch { /* try the next candidate */ }
        }
        if (!updated) return
        const at = new Date().toISOString()
        dispatch('order:updated', { order: updated, simulated: true, at })
        dispatch('notification', {
          id: `sim-${Date.now()}`, kind: 'order', simulated: true, at,
          title: `Order ${updated.order_number} — ${updated.status}`,
          message: `Simulated live update: ${updated.customer_name || 'a customer'}'s ${updated.order_type} order (${updated.total ? `PKR ${Number(updated.total).toLocaleString('en-PK')}` : ''}) moved to ${updated.status}.`,
          orderId: updated.id, orderNumber: updated.order_number,
        })
        dispatch('dashboard:updated', { dashboard: demo.computeDashboard(), simulated: true, at })
      } catch (e) { console.error('[realtime] simulated tick failed', e) }
    }
    const timer = setInterval(tick, SIM_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [demoMode, user, dispatch]) // eslint-disable-line react-hooks/exhaustive-deps

  const unreadCount = notifications.filter((n) => !n.read).length
  const markAllRead = useCallback(() => setNotifications((prev) => prev.map((n) => ({ ...n, read: true }))), [])
  const clearNotifications = useCallback(() => setNotifications([]), [])

  return (
    <RealtimeContext.Provider value={{ status, notifications, feed: notifications, unreadCount, markAllRead, clearNotifications, subscribe }}>
      {children}
    </RealtimeContext.Provider>
  )
}
