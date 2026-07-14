import { useDispatch } from 'react-redux'
import { deleteInteraction, setEditingId } from '../store/interactionsSlice.js'

const sentimentClass = {
  Positive: 'badge-positive',
  Neutral: 'badge-neutral',
  Negative: 'badge-negative',
}

export default function InteractionCard({ item }) {
  const dispatch = useDispatch()

  return (
    <div className="interaction-item">
      <div className="interaction-top">
        <div>
          <div className="interaction-hcp">{item.hcp_name}</div>
          <div className="interaction-meta">
            {item.hcp_specialty ? `${item.hcp_specialty} · ` : ''}
            {item.interaction_type} · {new Date(item.created_at).toLocaleDateString()} · via {item.source}
          </div>
        </div>
        <span className={`badge ${sentimentClass[item.sentiment] || 'badge-neutral'}`}>
          {item.sentiment || 'Neutral'}
        </span>
      </div>

      {item.products_discussed && (
        <div className="interaction-meta" style={{ marginTop: 8 }}>
          Products: {item.products_discussed}
        </div>
      )}

      {item.summary && <div className="interaction-summary">{item.summary}</div>}

      {item.compliance_flag && item.compliance_flag !== 'None' && (
        <div style={{ marginTop: 10 }}>
          <span className="badge badge-flag">Compliance: {item.compliance_flag}</span>
          {item.compliance_reason && (
            <div className="interaction-meta" style={{ marginTop: 4 }}>{item.compliance_reason}</div>
          )}
        </div>
      )}

      <div className="interaction-actions">
        <button className="btn btn-secondary" onClick={() => dispatch(setEditingId(item.id))}>Edit</button>
        <button className="btn btn-secondary" onClick={() => dispatch(deleteInteraction(item.id))}>Delete</button>
      </div>
    </div>
  )
}
