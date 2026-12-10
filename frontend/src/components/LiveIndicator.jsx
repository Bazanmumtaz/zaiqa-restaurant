import { useRealtime } from '../realtime/RealtimeContext'

// Status pill in the top bar. Reflects real connection state:
// green "Live" when socket is connected, amber "Simulated live" in Demo Mode,
// grey "Offline" otherwise.
export default function LiveIndicator() {
  const { status } = useRealtime()
  const map = {
    live: {
      cls: 'live',
      label: 'Live',
      title: 'Connected to the live server — orders, tables and sales update instantly.',
    },
    simulated: {
      cls: 'simulated',
      label: 'Simulated live',
      title: 'Demo Mode — updates are simulated from local demo data every ~25 seconds, not from a real server.',
    },
    offline: {
      cls: 'offline',
      label: 'Offline',
      title: 'Not connected to live updates — data loads from the API and refreshes on navigation.',
    },
  }
  const m = map[status] || map.offline
  return (
    <span className="live-indicator" title={m.title}>
      <span className={`live-dot ${m.cls}`} aria-hidden="true" />
      {m.label}
    </span>
  )
}
