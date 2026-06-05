import React, { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { getMe } from './store/slices/authSlice.js'
import { toast } from 'react-hot-toast'

// Components
import Login from './components/auth/Login.jsx'
import Register from './components/auth/Register.jsx'
import Dashboard from './components/dashboard/Dashboard.jsx'
import Whiteboard from './components/whiteboard/Whiteboard.jsx'
import PreJoinWhiteboard from './components/whiteboard/PreJoinWhiteboard.jsx'
import ProtectedRoute from './components/common/ProtectedRoute.jsx'
import LoadingSpinner from './components/common/LoadingSpinner.jsx'

function App() {
  const dispatch = useDispatch()
  const { isAuthenticated, loading, error } = useSelector((state) => state.auth)

  useEffect(() => {
    // Check if user is authenticated on app load
    if (isAuthenticated) {
      dispatch(getMe())
    }
  }, [dispatch, isAuthenticated])

  useEffect(() => {
    // Show error toast if there's an error
    if (error) {
      toast.error(error)
    }
  }, [error])

  if (loading) {
    return <LoadingSpinner />
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50">
      <Routes>
        {/* Public Routes */}
        <Route 
          path="/login" 
          element={
            isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />
          } 
        />
        <Route 
          path="/register" 
          element={
            isAuthenticated ? <Navigate to="/dashboard" replace /> : <Register />
          } 
        />
        
        {/* Protected Routes */}
        <Route 
          path="/dashboard" 
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/whiteboard" 
          element={
            <ProtectedRoute>
              <Whiteboard />
            </ProtectedRoute>
          } 
        />
                <Route 
          path="/whiteboard/:shareId" 
          element={
            <ProtectedRoute>
              <Whiteboard />
            </ProtectedRoute>
          }
        />
        <Route 
          path="/join/:shareId" 
          element={
            <ProtectedRoute>
              <PreJoinWhiteboard />
            </ProtectedRoute>
          }
        />
        
        {/* Default redirect */}
        <Route 
          path="/" 
          element={
            isAuthenticated ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />
          } 
        />
        
        {/* Catch all route */}
        <Route 
          path="*" 
          element={
            isAuthenticated ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />
          } 
        />
      </Routes>
    </div>
  )
}

export default App 