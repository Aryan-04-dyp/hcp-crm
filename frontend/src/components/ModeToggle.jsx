import { useDispatch, useSelector } from 'react-redux'
import { setMode } from '../store/interactionsSlice.js'

export default function ModeToggle() {
  const mode = useSelector((s) => s.interactions.mode)
  const dispatch = useDispatch()

  return (
    <div className="mode-toggle" role="tablist" aria-label="Log interaction mode">
      <button
        role="tab"
        aria-selected={mode === 'form'}
        className={mode === 'form' ? 'active' : ''}
        onClick={() => dispatch(setMode('form'))}
      >
        Structured form
      </button>
      <button
        role="tab"
        aria-selected={mode === 'chat'}
        className={mode === 'chat' ? 'active' : ''}
        onClick={() => dispatch(setMode('chat'))}
      >
        Chat with agent
      </button>
    </div>
  )
}
