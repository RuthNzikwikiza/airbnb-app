import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import NProgress from 'nprogress'
import 'nprogress/nprogress.css'
import { ListingsPage, ListingDetailPage, BookingFormPage } from './features/listings'
import { LoginPage, RegisterPage, ProtectedRoute } from './features/auth'
import { MyBookingsPage } from './features/bookings'
import { HostDashboard, CreateListingPage, EditListingPage } from './features/host'
import { AdminDashboard } from './features/admin'
import { Navbar } from './shared/components/Navbar'
import { NotFoundPage } from './shared/components/NotFoundPage'
import { Spinner } from './shared/components/Spinner'

const DashboardPage = lazy(() =>
  import('./features/auth/pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
)

function RouteProgress() {
  const location = useLocation()
  useEffect(() => {
    NProgress.start()
    const timer = setTimeout(() => NProgress.done(), 300)
    return () => { clearTimeout(timer); NProgress.done() }
  }, [location])
  return null
}

function App() {
  return (
    <BrowserRouter>
      <RouteProgress />
      <Routes>
        {/* Public */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Listings */}
        <Route path="/listings" element={
          <ProtectedRoute><Navbar /><ListingsPage /></ProtectedRoute>
        } />
        <Route path="/listings/:id" element={
          <ProtectedRoute><Navbar /><ListingDetailPage /></ProtectedRoute>
        } />
        <Route path="/listings/:id/book" element={
          <ProtectedRoute><Navbar /><BookingFormPage /></ProtectedRoute>
        } />

        {/* Guest */}
        <Route path="/bookings" element={
          <ProtectedRoute><Navbar /><MyBookingsPage /></ProtectedRoute>
        } />

        {/* Dashboard */}
        <Route path="/dashboard" element={
          <ProtectedRoute>
            <Navbar />
            <Suspense fallback={<Spinner />}><DashboardPage /></Suspense>
          </ProtectedRoute>
        } />

        {/* Host */}
        <Route path="/host" element={
          <ProtectedRoute><Navbar /><HostDashboard /></ProtectedRoute>
        } />
        <Route path="/host/create" element={
          <ProtectedRoute><Navbar /><CreateListingPage /></ProtectedRoute>
        } />
        <Route path="/host/edit/:id" element={
          <ProtectedRoute><Navbar /><EditListingPage /></ProtectedRoute>
        } />

        {/* Admin */}
        <Route path="/admin" element={
          <ProtectedRoute><Navbar /><AdminDashboard /></ProtectedRoute>
        } />

        <Route path="/" element={<Navigate to="/listings" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App