const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`${res.status} ${body}`)
  }
  return res.json()
}

export const api = {
  listInteractions: () => request('/interactions/'),
  createInteraction: (payload) => request('/interactions/', { method: 'POST', body: JSON.stringify(payload) }),
  updateInteraction: (id, payload) => request(`/interactions/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteInteraction: (id) => request(`/interactions/${id}`, { method: 'DELETE' }),
  sendChat: (message, threadId = 'rep-session') =>
    request('/chat/', { method: 'POST', body: JSON.stringify({ message, thread_id: threadId }) }),
}
