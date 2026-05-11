import { useAuth } from '../context/AuthContext'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import { useListings } from '../../listings/hooks/useListings'
import { Link, useNavigate } from 'react-router-dom'
import { Spinner } from '../../../shared/components/Spinner'
import numeral from 'numeral'
import toast from 'react-hot-toast'
import type { Listing, Booking } from '../../../types'
import './DashboardPage.css'

const FALLBACKS: Record<string, string> = {
  apartment: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=400&h=260&fit=crop',
  house: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=400&h=260&fit=crop',
  villa: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=400&h=260&fit=crop',
  cabin: 'https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?w=400&h=260&fit=crop',
}
const DEFAULT_IMG = 'https://images.unsplash.com/photo-1493246507139-91e8fad9978e?w=400&h=260&fit=crop'

function getImg(listing: Partial<Listing>): string {
  return listing.photos?.[0]?.url ?? FALLBACKS[listing.type ?? ''] ?? DEFAULT_IMG
}

function GuestDashboard() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const { data: listingsData } = useListings()
  const allListings = listingsData?.data ?? []

  const { data: saved = [] } = useQuery<string[]>({
    queryKey: ['saved'],
    queryFn: () => JSON.parse(localStorage.getItem('zuri_saved') ?? '[]'),
    staleTime: Infinity,
  })

  const savedListings = allListings.filter((l) => saved.includes(l.id))

  const { data: myBookings = [], isLoading: bookingsLoading } = useQuery<Booking[]>({
    queryKey: ['bookings', 'me'],
    queryFn: () => api.get<Booking[]>('/api/v1/bookings'),
    staleTime: 2 * 60 * 1000,
  })

  const cancelBooking = useMutation({
    mutationFn: (id: string) => api.delete(`/api/v1/bookings/${id}`),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['bookings', 'me'] })
      const prev = queryClient.getQueryData<Booking[]>(['bookings', 'me'])
      queryClient.setQueryData<Booking[]>(['bookings', 'me'], (old = []) =>
        old.filter((b) => b.id !== id)
      )
      return { prev }
    },
    onError: (_e, _id, ctx) => {
      queryClient.setQueryData(['bookings', 'me'], ctx?.prev)
      toast.error('Failed to cancel booking')
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['bookings', 'me'] }),
    onSuccess: () => toast('Booking cancelled'),
  })

  const confirmedCount = myBookings.filter((b) => b.status === 'CONFIRMED').length
  const pendingCount = myBookings.filter((b) => b.status === 'PENDING').length

  return (
    <div className="dashboard">
      <div className="dashboard__header">
        <div>
          <h1 className="dashboard__title">Welcome, {user?.name} 👋</h1>
          <p className="dashboard__subtitle">Guest Dashboard</p>
        </div>
        <Link to="/listings" className="dashboard__cta">Browse Listings</Link>
      </div>

      <div className="dashboard__stats">
        <div className="dashboard__stat">
          <p className="dashboard__stat-value">{myBookings.length}</p>
          <p className="dashboard__stat-label">Total bookings</p>
        </div>
        <div className="dashboard__stat dashboard__stat--green">
          <p className="dashboard__stat-value">{confirmedCount}</p>
          <p className="dashboard__stat-label">Confirmed</p>
        </div>
        <div className="dashboard__stat dashboard__stat--yellow">
          <p className="dashboard__stat-value">{pendingCount}</p>
          <p className="dashboard__stat-label">Pending</p>
        </div>
        <div className="dashboard__stat dashboard__stat--blue">
          <p className="dashboard__stat-value">{saved.length}</p>
          <p className="dashboard__stat-label">Saved listings</p>
        </div>
      </div>

      {/* My Bookings */}
      <div className="dashboard__section">
        <div className="dashboard__section-header">
          <h2 className="dashboard__section-title">My Bookings</h2>
          <Link to="/bookings" className="dashboard__see-all">See all →</Link>
        </div>

        {bookingsLoading ? (
          <Spinner />
        ) : myBookings.length === 0 ? (
          <div className="dashboard__empty">
            <p className="dashboard__empty-icon">🏠</p>
            <p>No bookings yet.</p>
            <Link to="/listings" className="dashboard__link">Find your first stay →</Link>
          </div>
        ) : (
          <div className="dashboard__bookings">
            {myBookings.slice(0, 4).map((booking) => {
              const img = getImg(booking.listing ?? {})
              return (
                <div key={booking.id} className="dashboard__booking-card">
                  <img src={img} alt={booking.listing?.title} className="dashboard__booking-img" />
                  <div className="dashboard__booking-info">
                    <p className="dashboard__booking-title">
                      {booking.listing?.title ?? 'Listing'}
                    </p>
                    <p className="dashboard__booking-location">
                      {booking.listing?.location ?? ''}
                    </p>
                    <p className="dashboard__booking-dates">
                      {new Date(booking.checkIn).toLocaleDateString()} —{' '}
                      {new Date(booking.checkOut).toLocaleDateString()}
                    </p>
                    <p className="dashboard__booking-price">
                      {numeral(booking.totalPrice).format('$0,0')}
                    </p>
                    <span
                      className={`dashboard__status dashboard__status--${booking.status.toLowerCase()}`}
                    >
                      {booking.status}
                    </span>
                  </div>
                  {booking.status !== 'CANCELLED' && (
                    <button
                      className="dashboard__booking-cancel"
                      onClick={() => cancelBooking.mutate(booking.id)}
                      disabled={cancelBooking.isPending}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
      <div className="dashboard__section">
        <h2 className="dashboard__section-title">Saved Listings</h2>
        {savedListings.length === 0 ? (
          <div className="dashboard__empty">
            <p className="dashboard__empty-icon">❤️</p>
            <p>No saved listings yet. Click the heart on any listing to save it.</p>
          </div>
        ) : (
          <div className="dashboard__saved-grid">
            {savedListings.map((l) => (
              <Link key={l.id} to={`/listings/${l.id}`} className="dashboard__saved-card">
                <img src={getImg(l)} alt={l.title} className="dashboard__saved-img" />
                <div className="dashboard__saved-info">
                  <p className="dashboard__saved-title">{l.title}</p>
                  <p className="dashboard__saved-location">{l.location}</p>
                  <p className="dashboard__saved-price">
                    {numeral(l.pricePerNight).format('$0,0')} / night
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
function HostDashboard() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const { data: hostData, isLoading } = useQuery<{ data: Listing[] }>({
    queryKey: ['host', 'listings'],
    queryFn: () => api.get<{ data: Listing[] }>('/api/v1/listings?limit=100'),
    staleTime: 2 * 60 * 1000,
  })

  const allFetched = hostData?.data ?? []
  const hostListings = allFetched.filter((l) => l.hostId === user?.id)

  const deleteListing = useMutation({
    mutationFn: (id: string) => api.delete(`/api/v1/listings/${id}`),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['host', 'listings'] })
      const prev = queryClient.getQueryData<{ data: Listing[] }>(['host', 'listings'])
      queryClient.setQueryData<{ data: Listing[] }>(['host', 'listings'], (old) =>
        old ? { ...old, data: old.data.filter((l) => l.id !== id) } : old
      )
      return { prev }
    },
    onError: (_e, _id, ctx) => {
      queryClient.setQueryData(['host', 'listings'], ctx?.prev)
      toast.error('Failed to delete listing')
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['host', 'listings'] })
      queryClient.invalidateQueries({ queryKey: ['listings'] })
    },
    onSuccess: () => toast('Listing deleted'),
  })

  const portfolioValue = hostListings.reduce((s, l) => s + l.pricePerNight, 0)

  if (isLoading) return <Spinner />

  return (
    <div className="dashboard">
      <div className="dashboard__header">
        <div>
          <h1 className="dashboard__title">Welcome, {user?.name} 👋</h1>
          <p className="dashboard__subtitle">Host Dashboard</p>
        </div>
        <Link to="/host/create" className="dashboard__cta">+ Add Listing</Link>
      </div>

      <div className="dashboard__stats">
        <div className="dashboard__stat">
          <p className="dashboard__stat-value">{hostListings.length}</p>
          <p className="dashboard__stat-label">Your listings</p>
        </div>
        <div className="dashboard__stat dashboard__stat--green">
          <p className="dashboard__stat-value">{hostListings.length}</p>
          <p className="dashboard__stat-label">Active</p>
        </div>
        <div className="dashboard__stat dashboard__stat--blue">
          <p className="dashboard__stat-value">
            {numeral(portfolioValue).format('$0,0')}
          </p>
          <p className="dashboard__stat-label">Portfolio / night</p>
        </div>
        <div className="dashboard__stat dashboard__stat--yellow">
          <p className="dashboard__stat-value">
            {hostListings.length > 0
              ? numeral(portfolioValue / hostListings.length).format('$0,0')
              : '$0'}
          </p>
          <p className="dashboard__stat-label">Avg price / night</p>
        </div>
      </div>

      <div className="dashboard__section">
        <div className="dashboard__section-header">
          <h2 className="dashboard__section-title">Your Listings</h2>
          <Link to="/host/create" className="dashboard__see-all">+ New listing</Link>
        </div>

        {hostListings.length === 0 ? (
          <div className="dashboard__empty">
            <p className="dashboard__empty-icon">🏡</p>
            <p>No listings yet. Create your first one!</p>
            <Link to="/host/create" className="dashboard__link">Create listing →</Link>
          </div>
        ) : (
          <div className="dashboard__host-listings">
            {hostListings.map((listing) => (
              <div key={listing.id} className="dashboard__host-card">
                <img
                  src={getImg(listing)}
                  alt={listing.title}
                  className="dashboard__host-img"
                />
                <div className="dashboard__host-info">
                  <p className="dashboard__host-title">{listing.title}</p>
                  <p className="dashboard__host-location">{listing.location}</p>
                  <p className="dashboard__host-price">
                    {numeral(listing.pricePerNight).format('$0,0')} / night
                  </p>
                  <p className="dashboard__host-meta">
                    {listing.guests} guests · {listing.type}
                  </p>
                  <p className="dashboard__host-amenities">
                    {listing.amenities.slice(0, 3).join(' · ')}
                    {listing.amenities.length > 3 && ` +${listing.amenities.length - 3} more`}
                  </p>
                </div>
                <div className="dashboard__host-actions">
                  <Link to={`/listings/${listing.id}`} className="dashboard__host-view">
                    View
                  </Link>
                  <Link to={`/host/edit/${listing.id}`} className="dashboard__host-edit">
                    Edit
                  </Link>
                  <button
                    className="dashboard__host-delete"
                    disabled={deleteListing.isPending}
                    onClick={() => {
                      if (confirm(`Delete "${listing.title}"?`)) {
                        deleteListing.mutate(listing.id)
                      }
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
function AdminDashboard() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const { data: listingsData } = useListings()
  const allListings = listingsData?.data ?? []

  const { data: usersData } = useQuery<{ data: any[] }>({
    queryKey: ['admin', 'users'],
    queryFn: () => api.get<{ data: any[] }>('/api/v1/users'),
    staleTime: 2 * 60 * 1000,
  })
  const allUsers = usersData?.data ?? []

  const { data: allBookings = [] } = useQuery<Booking[]>({
    queryKey: ['admin', 'bookings'],
    queryFn: () => api.get<Booking[]>('/api/v1/bookings'),
    staleTime: 2 * 60 * 1000,
  })

  const totalRevenue = allBookings.reduce((s, b) => s + b.totalPrice, 0)

  const deleteListingMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/v1/listings/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['listings'] })
      toast('Listing removed')
    },
    onError: (e: Error) => toast.error(e.message),
  })

  return (
    <div className="dashboard">
      <div className="dashboard__header">
        <div>
          <h1 className="dashboard__title">Admin Dashboard </h1>
          <p className="dashboard__subtitle">Platform overview — logged in as {user?.name}</p>
        </div>
      </div>

      <div className="dashboard__stats">
        <div className="dashboard__stat">
          <p className="dashboard__stat-value">{allUsers.length}</p>
          <p className="dashboard__stat-label">Total users</p>
        </div>
        <div className="dashboard__stat dashboard__stat--blue">
          <p className="dashboard__stat-value">{allListings.length}</p>
          <p className="dashboard__stat-label">Total listings</p>
        </div>
        <div className="dashboard__stat dashboard__stat--green">
          <p className="dashboard__stat-value">{allBookings.length}</p>
          <p className="dashboard__stat-label">Total bookings</p>
        </div>
        <div className="dashboard__stat dashboard__stat--yellow">
          <p className="dashboard__stat-value">{numeral(totalRevenue).format('$0,0')}</p>
          <p className="dashboard__stat-label">Total revenue</p>
        </div>
      </div>
      <div className="dashboard__section">
        <h2 className="dashboard__section-title">All Users</h2>
        <div className="dashboard__table">
          <div className="dashboard__table-head" style={{ gridTemplateColumns: '2fr 2fr 1fr 1fr' }}>
            <span>Name</span>
            <span>Email</span>
            <span>Role</span>
            <span>Username</span>
          </div>
          {allUsers.map((u: any) => (
            <div
              key={u.id}
              className="dashboard__table-row"
              style={{ gridTemplateColumns: '2fr 2fr 1fr 1fr' }}
            >
              <span className="dashboard__table-name">{u.name}</span>
              <span className="dashboard__table-muted">{u.email}</span>
              <span className={`dashboard__role-badge dashboard__role-badge--${u.role?.toLowerCase()}`}>
                {u.role}
              </span>
              <span className="dashboard__table-muted">@{u.username}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="dashboard__section">
        <h2 className="dashboard__section-title">All Bookings</h2>
        {allBookings.length === 0 ? (
          <div className="dashboard__empty"><p>No bookings yet.</p></div>
        ) : (
          <div className="dashboard__table">
            <div
              className="dashboard__table-head"
              style={{ gridTemplateColumns: '2fr 1.5fr 2fr 1fr 1fr' }}
            >
              <span>Listing</span>
              <span>Guest</span>
              <span>Dates</span>
              <span>Total</span>
              <span>Status</span>
            </div>
            {allBookings.map((b) => (
              <div
                key={b.id}
                className="dashboard__table-row"
                style={{ gridTemplateColumns: '2fr 1.5fr 2fr 1fr 1fr' }}
              >
                <span className="dashboard__table-name">
                  {b.listing?.title ?? b.listingId}
                </span>
                <span className="dashboard__table-muted">
                  {b.guest?.name ?? b.guestId}
                </span>
                <span className="dashboard__table-muted" style={{ fontSize: 12 }}>
                  {new Date(b.checkIn).toLocaleDateString()} —{' '}
                  {new Date(b.checkOut).toLocaleDateString()}
                </span>
                <span className="dashboard__table-price">
                  {numeral(b.totalPrice).format('$0,0')}
                </span>
                <span className={`dashboard__status dashboard__status--${b.status.toLowerCase()}`}>
                  {b.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="dashboard__section">
        <h2 className="dashboard__section-title">All Listings</h2>
        <div className="dashboard__table">
          <div
            className="dashboard__table-head"
            style={{ gridTemplateColumns: '2fr 1.5fr 1fr 1fr 80px' }}
          >
            <span>Title</span>
            <span>Location</span>
            <span>Price/night</span>
            <span>Type</span>
            <span>Action</span>
          </div>
          {allListings.map((l) => (
            <div
              key={l.id}
              className="dashboard__table-row"
              style={{ gridTemplateColumns: '2fr 1.5fr 1fr 1fr 80px' }}
            >
              <span className="dashboard__table-name">{l.title}</span>
              <span className="dashboard__table-muted">{l.location}</span>
              <span className="dashboard__table-price">
                {numeral(l.pricePerNight).format('$0,0')}
              </span>
              <span className="dashboard__table-muted">{l.type}</span>
              <button
                className="dashboard__admin-remove"
                onClick={() => {
                  if (confirm(`Remove "${l.title}"?`)) deleteListingMutation.mutate(l.id)
                }}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
export function DashboardPage() {
  const { user } = useAuth()

  if (!user) return <Spinner />

  if (user.role === 'GUEST') return <GuestDashboard />
  if (user.role === 'HOST') return <HostDashboard />
  if (user.role === 'ADMIN') return <AdminDashboard />

  return (
    <div style={{ padding: 40, textAlign: 'center', color: '#6b7280' }}>
      Unknown role: {user.role}
    </div>
  )
}