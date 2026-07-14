import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchInteractions } from './store/interactionsSlice.js'
import LogInteractionScreen from './components/LogInteractionScreen.jsx'
import InteractionList from './components/InteractionList.jsx'
import EditInteractionModal from './components/EditInteractionModal.jsx'
import PulseRule from './components/PulseRule.jsx'
import './styles/components.css'

export default function App() {
  const dispatch = useDispatch()
  const editingId = useSelector((s) => s.interactions.editingId)

  useEffect(() => {
    dispatch(fetchInteractions())
  }, [dispatch])

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <h1 className="app-title">HCP module — log interaction</h1>
          <p className="app-subtitle">AI-first CRM for field representatives · form or chat, your call</p>
        </div>
      </header>

      <PulseRule />

      <div style={{ marginTop: 20 }}>
        <LogInteractionScreen />

        <div className="card">
          <div className="section-label">Recent interactions</div>
          <InteractionList />
        </div>
      </div>

      {editingId && <EditInteractionModal />}
    </div>
  )
}
