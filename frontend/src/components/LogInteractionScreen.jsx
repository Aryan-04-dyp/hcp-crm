import { useSelector } from 'react-redux'
import ModeToggle from './ModeToggle.jsx'
import StructuredForm from './StructuredForm.jsx'
import ChatInterface from './ChatInterface.jsx'

export default function LogInteractionScreen() {
  const mode = useSelector((s) => s.interactions.mode)

  return (
    <div className="card">
      <div className="section-label">Log interaction</div>
      <ModeToggle />
      {mode === 'form' ? <StructuredForm /> : <ChatInterface />}
    </div>
  )
}
