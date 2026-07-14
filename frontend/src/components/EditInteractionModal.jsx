import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { setEditingId, updateInteraction } from '../store/interactionsSlice.js'

export default function EditInteractionModal() {
  const dispatch = useDispatch()
  const editingId = useSelector((s) => s.interactions.editingId)
  const item = useSelector((s) => s.interactions.items.find((i) => i.id === editingId))
  const [form, setForm] = useState(item || {})

  if (!item) return null

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const close = () => dispatch(setEditingId(null))

  const save = async (e) => {
    e.preventDefault()
    await dispatch(updateInteraction({
      id: item.id,
      payload: {
        hcp_name: form.hcp_name,
        hcp_specialty: form.hcp_specialty,
        interaction_type: form.interaction_type,
        products_discussed: form.products_discussed,
        sentiment: form.sentiment,
        summary: form.summary,
      },
    }))
  }

  return (
    <div className="modal-overlay" onClick={close}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="section-label">Edit interaction</div>
        <form onSubmit={save}>
          <div className="field-row">
            <div className="field">
              <label>HCP name</label>
              <input value={form.hcp_name || ''} onChange={update('hcp_name')} />
            </div>
            <div className="field">
              <label>Specialty</label>
              <input value={form.hcp_specialty || ''} onChange={update('hcp_specialty')} />
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label>Interaction type</label>
              <select value={form.interaction_type || 'Visit'} onChange={update('interaction_type')}>
                {['Visit', 'Call', 'Email', 'Virtual'].map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Sentiment</label>
              <select value={form.sentiment || 'Neutral'} onChange={update('sentiment')}>
                {['Positive', 'Neutral', 'Negative'].map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="field" style={{ marginBottom: 14 }}>
            <label>Products discussed</label>
            <input value={form.products_discussed || ''} onChange={update('products_discussed')} />
          </div>
          <div className="field" style={{ marginBottom: 4 }}>
            <label>Summary</label>
            <textarea value={form.summary || ''} onChange={update('summary')} />
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={close}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save changes</button>
          </div>
        </form>
      </div>
    </div>
  )
}
