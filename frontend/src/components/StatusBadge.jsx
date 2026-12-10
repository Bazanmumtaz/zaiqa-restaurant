const COLORS = {
  pending: '#9A7B3C',
  confirmed: '#3B6EA5',
  preparing: '#6B5B95',
  ready: '#2D6A4F',
  delivered: '#2D6A4F',
  completed: '#2D6A4F',
  cancelled: '#7A2E3A',
  available: '#2D6A4F',
  occupied: '#7A2E3A',
  reserved: '#9A7B3C',
}

export default function StatusBadge({ status }) {
  const color = COLORS[status] || '#64748B'
  return (
    <span
      className="status-badge"
      style={{
        background: `${color}18`,
        color,
        border: `1.5px solid ${color}40`,
        letterSpacing: '0.02em',
      }}
    >
      {String(status || '')
        .replace(/-/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase())}
    </span>
  )
}
