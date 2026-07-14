import { configureStore } from '@reduxjs/toolkit'
import interactionsReducer from './interactionsSlice.js'

export const store = configureStore({
  reducer: {
    interactions: interactionsReducer,
  },
})
