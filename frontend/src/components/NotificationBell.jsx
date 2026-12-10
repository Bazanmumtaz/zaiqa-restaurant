import { useState } from 'react'
import { useRealtime } from '../realtime/RealtimeContext'

function timeOf(iso) {
  try {
    return new Date(iso).toLocaleTimeString('en-PK', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  } catch {
    return ''
  }
}

export default function NotificationBell() {
  const { notifications, unreadCount, markAllRead, clearNotifications } = useRealtime()
  const [open, setOpen] = useState(false)

  return (
    <div className="bell-wrap">
      <button
        className="bell-btn"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications, ${unreadCount} unread`}
        title="Notifications"
      >
        🔔
        {unreadCount > 0 && (
          <span className="bell-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>
      {open && (
        <>
          <div className="bell-backdrop" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="bell-panel">
            <div className="bell-panel-head">
              <strong>Notifications</strong>
              <span>
                <button className="btn btn-ghost btn-sm" onClick={markAllRead}>Mark all read</button>{' '}
                <button className="btn btn-ghost btn-sm" onClick={clearNotifications}>Clear</button>
              </span>
            </div>
            {notifications.length === 0 ? (
              <p className="fine-print" style={{ padding: '12px 4px', textAlign: 'center' }}>
                No notifications yet — new orders, status changes and reservations will appear here live.
              </p>
            ) : (
              <ul className="bell-list">
                {notifications.slice(0, 15).map((n) => (
                  <li key={n.id} className={n.read ? 'read' : 'unread'}>
                    <div className="bell-item-title">
                      {n.title}
                      {n.simulated && <span className="sim-tag">Simulated</span>}
                    </div>
                    <div className="fine-print">{n.message}</div>
                    <div className="fine-print" style={{ marginTop: 2 }}>{timeOf(n.at)}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  )
}
