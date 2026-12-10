const STEPS = ['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'completed']
const LABELS = {
  pending: 'Order placed',
  confirmed: 'Confirmed',
  preparing: 'Preparing',
  ready: 'Ready',
  delivered: 'Delivered',
  completed: 'Completed',
}
const ICONS = {
  pending: '1',
  confirmed: '2',
  preparing: '3',
  ready: '4',
  delivered: '5',
  completed: '6',
}

export default function OrderTimeline({ status, orderType }) {
  if (status === 'cancelled') {
    return (
      <div className="timeline cancelled">
        <div className="timeline-step done">
          <span className="dot">✕</span>
          <span>Order cancelled</span>
        </div>
      </div>
    )
  }
  const steps = orderType === 'delivery' ? STEPS : STEPS.filter((s) => s !== 'delivered')
  const currentIdx = steps.indexOf(status)
  return (
    <ol className="timeline">
      {steps.map((s, i) => (
        <li
          key={s}
          className={`timeline-step ${i < currentIdx ? 'done' : i === currentIdx ? 'current' : ''}`}
        >
          <span className="dot">{i < currentIdx ? '✓' : ICONS[s] || i + 1}</span>
          <span className="timeline-label">{LABELS[s]}</span>
        </li>
      ))}
    </ol>
  )
}
