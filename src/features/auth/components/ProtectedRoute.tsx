import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

interface ProtectedRouteProps {
  children: React.ReactNode
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, isAdminUser } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // Admins should never see the listings page — redirect to admin dashboard
  if (isAdminUser && (location.pathname === '/listings' || location.pathname === '/')) {
    return <Navigate to="/admin" replace />
  }

  return <>{children}</>
}