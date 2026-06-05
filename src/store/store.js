import { configureStore } from '@reduxjs/toolkit'
import authReducer from './slices/authSlice.js'
import whiteboardReducer from './slices/whiteboardSlice.js'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    whiteboard: whiteboardReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['auth/loginSuccess', 'auth/registerSuccess'],
      },
      immutableCheck: {
        // Disable immutable check for better performance in development
        warnAfter: 128,
      },
    }),
}) 