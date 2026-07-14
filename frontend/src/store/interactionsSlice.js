import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { api } from '../api/client.js'

export const fetchInteractions = createAsyncThunk('interactions/fetchAll', async () => {
  return await api.listInteractions()
})

export const createInteraction = createAsyncThunk('interactions/create', async (payload) => {
  return await api.createInteraction(payload)
})

export const updateInteraction = createAsyncThunk('interactions/update', async ({ id, payload }) => {
  return await api.updateInteraction(id, payload)
})

export const deleteInteraction = createAsyncThunk('interactions/delete', async (id) => {
  await api.deleteInteraction(id)
  return id
})

export const sendChatMessage = createAsyncThunk('interactions/sendChat', async (message) => {
  return await api.sendChat(message)
})

const slice = createSlice({
  name: 'interactions',
  initialState: {
    mode: 'form', // 'form' | 'chat'
    items: [],
    status: 'idle',
    error: null,
    chatMessages: [
      { role: 'assistant', text: 'Tell me about a visit, call, or email you just had with an HCP and I\u2019ll log it for you.' },
    ],
    chatStatus: 'idle',
    editingId: null,
  },
  reducers: {
    setMode(state, action) {
      state.mode = action.payload
    },
    setEditingId(state, action) {
      state.editingId = action.payload
    },
    addLocalChatMessage(state, action) {
      state.chatMessages.push(action.payload)
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchInteractions.pending, (state) => { state.status = 'loading' })
      .addCase(fetchInteractions.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.items = action.payload
      })
      .addCase(fetchInteractions.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.error.message
      })
      .addCase(createInteraction.fulfilled, (state, action) => {
        state.items.unshift(action.payload)
      })
      .addCase(updateInteraction.fulfilled, (state, action) => {
        const idx = state.items.findIndex((i) => i.id === action.payload.id)
        if (idx !== -1) state.items[idx] = action.payload
        state.editingId = null
      })
      .addCase(deleteInteraction.fulfilled, (state, action) => {
        state.items = state.items.filter((i) => i.id !== action.payload)
      })
      .addCase(sendChatMessage.pending, (state) => {
        state.chatStatus = 'loading'
      })
      .addCase(sendChatMessage.fulfilled, (state, action) => {
        state.chatStatus = 'succeeded'
        state.chatMessages.push({ role: 'assistant', text: action.payload.reply, toolCalls: action.payload.tool_calls })
        if (action.payload.interaction) {
          const exists = state.items.some((i) => i.id === action.payload.interaction.id)
          if (!exists) state.items.unshift(action.payload.interaction)
        }
      })
      .addCase(sendChatMessage.rejected, (state, action) => {
        state.chatStatus = 'failed'
        state.chatMessages.push({ role: 'assistant', text: 'Something went wrong reaching the agent. Please try again.' })
      })
  },
})

export const { setMode, setEditingId, addLocalChatMessage } = slice.actions
export default slice.reducer
