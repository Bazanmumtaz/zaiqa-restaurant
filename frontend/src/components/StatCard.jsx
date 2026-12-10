export default function StatCard({ label, value, sub, accent = '#B91C1C' }) {
  return (
    <div className="stat-card" style={{ borderTop: `4px solid ${accent}` }}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  )
}
