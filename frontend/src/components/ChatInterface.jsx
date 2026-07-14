import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { sendChatMessage, addLocalChatMessage } from '../store/interactionsSlice.js'

export default function ChatInterface() {
  const dispatch = useDispatch()
  const messages = useSelector((s) => s.interactions.chatMessages)
  const chatStatus = useSelector((s) => s.interactions.chatStatus)
  const [draft, setDraft] = useState('')
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, chatStatus])

  const handleSend = async (e) => {
    e.preventDefault()
    const text = draft.trim()
    if (!text || chatStatus === 'loading') return
    dispatch(addLocalChatMessage({ role: 'user', text }))
    setDraft('')
    dispatch(sendChatMessage(text))
  }

  return (
    <div>
      <div className="chat-window">
        {messages.map((m, i) => (
          <div key={i} className={`chat-bubble ${m.role}`}>
            {m.text}
            {m.toolCalls && m.toolCalls.length > 0 && (
              <div>
                {m.toolCalls.map((tc, j) => (
                  <span key={j} className="chat-tool-tag">{tc.replaceAll('_', ' ')}</span>
                ))}
              </div>
            )}
          </div>
        ))}
        {chatStatus === 'loading' && (
          <div className="chat-bubble assistant">Thinking…</div>
        )}
        <div ref={bottomRef} />
      </div>

      <form className="chat-input-row" onSubmit={handleSend}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="e.g. Just met Dr. Kapoor, discussed Cardiox dosing, she was positive"
        />
        <button type="submit" className="btn btn-primary" disabled={chatStatus === 'loading'}>
          Send
        </button>
      </form>
    </div>
  )
}
