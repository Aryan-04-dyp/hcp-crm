import { useSelector } from 'react-redux'
import InteractionCard from './InteractionCard.jsx'

export default function InteractionList() {
  const items = useSelector((s) => s.interactions.items)
  const status = useSelector((s) => s.interactions.status)

  if (status === 'loading' && items.length === 0) {
    return <div className="interaction-meta">Loading interactions…</div>
  }

  if (items.length === 0) {
    return <div className="interaction-meta">No interactions logged yet. Use the form or chat above to add your first one.</div>
  }

  return (
    <div>
      {items.map((item) => <InteractionCard key={item.id} item={item} />)}
    </div>
  )
}
