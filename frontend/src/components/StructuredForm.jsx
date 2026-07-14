import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { createInteraction } from '../store/interactionsSlice.js'

const INTERACTION_TYPES = ['Visit', 'Call', 'Email', 'Virtual']
const SENTIMENTS = ['Positive', 'Neutral', 'Negative']

const initial = {
  hcp_name: '',
  hcp_specialty: '',
  interaction_type: 'Visit',
  products_discussed: '',
  sentiment: 'Neutral',
  raw_notes: '',
}

export default function StructuredForm() {
  const dispatch = useDispatch()
  const [form, setForm] = useState(initial)
  const [submitting, setSubmitting] = useState(false)

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.hcp_name.trim()) return
    setSubmitting(true)
    try {
      await dispatch(createInteraction({ ...form, source: 'form' })).unwrap()
      setForm(initial)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="field-row">
        <div className="field">
          <label htmlFor="hcp_name">HCP name</label>
          <input id="hcp_name" required value={form.hcp_name} onChange={update('hcp_name')} placeholder="Dr. Priya Sharma" />
        </div>
        <div className="field">
          <label htmlFor="hcp_specialty">Specialty</label>
          <input id="hcp_specialty" value={form.hcp_specialty} onChange={update('hcp_specialty')} placeholder="Cardiology" />
        </div>
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="interaction_type">Interaction type</label>
          <select id="interaction_type" value={form.interaction_type} onChange={update('interaction_type')}>
            {INTERACTION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="sentiment">Sentiment</label>
          <select id="sentiment" value={form.sentiment} onChange={update('sentiment')}>
            {SENTIMENTS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      <div className="field" style={{ marginBottom: 14 }}>
        <label htmlFor="products_discussed">Products discussed</label>
        <input id="products_discussed" value={form.products_discussed} onChange={update('products_discussed')} placeholder="Cardiox, Renalyn" />
      </div>

      <div className="field" style={{ marginBottom: 18 }}>
        <label htmlFor="raw_notes">Notes</label>
        <textarea id="raw_notes" value={form.raw_notes} onChange={update('raw_notes')} placeholder="What was discussed, any commitments made, next steps..." />
      </div>

      <button type="submit" className="btn btn-primary" disabled={submitting}>
        {submitting ? 'Logging…' : 'Log interaction'}
      </button>
    </form>
  )
}
