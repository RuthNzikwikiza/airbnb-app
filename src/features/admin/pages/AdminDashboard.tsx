import { useAdminStats } from '../hooks/useAdminStats'
import { useAllBookings } from '../hooks/useAllBookings'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import { Spinner } from '../../../shared/components/Spinner'
import numeral from 'numeral'
import dayjs from 'dayjs'
import clsx from 'clsx'
import toast from 'react-hot-toast'
import './AdminDashboard.css'

export function AdminDashboard() {
  const { data: stats, isLoading: statsLoading } = useAdminStats()
  const { data: bookings, isLoading: bookingsLoading } = useAllBookings()
  const queryClient = useQueryClient()

  // Fetch all users
  const { data: users, isLoading: usersLoading } = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: () => api.get<any[]>('/api/v1/admin/users'),
    staleTime: 2 * 60 * 1000,
  })

  // Fetch pending listings (moderation queue)
  const { data: pendingListings } = useQuery({
    queryKey: ['admin', 'pending'],
    queryFn: () => api.get<any>('/api/v1/admin/listings/pending').catch(() => ({ data: [] })),
    staleTime: 2 * 60 * 1000,
  })

  const banUser = useMutation({
    mutationFn: (userId: string) =>
      api.put(`/api/v1/admin/users/${userId}/ban`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] })
      toast('User banned')
    },
    onError: () => toast.error('Failed to ban user'),
  })

  const approveListing = useMutation({
    mutationFn: (listingId: number) =>
      api.put(`/api/v1/admin/listings/${listingId}/approve`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'pending'] })
      queryClient.invalidateQueries({ queryKey: ['listings'] })
      toast('Listing approved')
    },
    onError: () => toast.error('Failed to approve listing'),
  })

  const rejectListing = useMutation({
    mutationFn: (listingId: number) =>
      api.put(`/api/v1/admin/listings/${listingId}/reject`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'pending'] })
      toast('Listing rejected')
    },
    onError: () => toast.error('Failed to reject listing'),
  })

  if (statsLoading || bookingsLoading || usersLoading) return <Spinner />

  const pending = pendingListings?.data ?? []

  return (
    <div className="admin-dashboard">
      <h1 className="admin-title">Admin Dashboard</h1>

      {/* Stats */}
      <div className="admin-stats">
        <div className="admin-stat">
          <p className="admin-stat__value">{stats?.totalUsers ?? 0}</p>
          <p className="admin-stat__label">Total users</p>
        </div>
        <div className="admin-stat">
          <p className="admin-stat__value">{stats?.totalListings ?? 0}</p>
          <p className="admin-stat__label">Total listings</p>
        </div>
        <div className="admin-stat">
          <p className="admin-stat__value">{stats?.totalBookings ?? 0}</p>
          <p className="admin-stat__label">Total bookings</p>
        </div>
        <div className="admin-stat">
          <p className="admin-stat__value">
            {numeral(stats?.totalRevenue ?? 0).format('$0,0')}
          </p>
          <p className="admin-stat__label">Total revenue</p>
        </div>
      </div>

      {/* Moderation queue */}
      {pending.length > 0 && (
        <div className="admin-section">
          <h2 className="admin-section__title">
            Moderation queue
            <span className="admin-badge">{pending.length}</span>
          </h2>
          <div className="admin-table">
            <div className="admin-table__head">
              <span>Listing</span>
              <span>Host</span>
              <span>Actions</span>
            </div>
            {pending.map((listing: any) => (
              <div key={listing.id} className="admin-table__row">
                <div className="admin-table__listing">
                  <img src={listing.imageUrl} alt={listing.title} className="admin-table__img" />
                  <div>
                    <p className="admin-table__name">{listing.title}</p>
                    <p className="admin-table__sub">{listing.location}</p>
                  </div>
                </div>
                <span className="admin-table__sub">{listing.host?.name ?? 'Unknown'}</span>
                <div className="admin-table__actions">
                  <button
                    className="admin-btn admin-btn--approve"
                    onClick={() => approveListing.mutate(listing.id)}
                  >
                    Approve
                  </button>
                  <button
                    className="admin-btn admin-btn--reject"
                    onClick={() => rejectListing.mutate(listing.id)}
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* All bookings */}
      <div className="admin-section">
        <h2 className="admin-section__title">All bookings</h2>
        {!bookings?.length ? (
          <p className="admin-empty">No bookings yet.</p>
        ) : (
          <div className="admin-table">
            <div className="admin-table__head admin-table__head--bookings">
              <span>Guest</span>
              <span>Listing</span>
              <span>Dates</span>
              <span>Total</span>
              <span>Status</span>
            </div>
            {bookings.map((booking: any) => (
              <div key={booking.id} className="admin-table__row admin-table__row--bookings">
                <span className="admin-table__sub">{booking.guest?.name ?? booking.guestId}</span>
                <span className="admin-table__sub">{booking.listing?.title ?? booking.listingId}</span>
                <span className="admin-table__sub">
                  {dayjs(booking.checkIn).format('MMM D')} — {dayjs(booking.checkOut).format('MMM D, YYYY')}
                </span>
                <span className="admin-table__price">
                  {numeral(booking.totalPrice).format('$0,0')}
                </span>
                <span className={clsx('admin-table__status', {
                  'admin-table__status--confirmed': booking.status === 'CONFIRMED',
                  'admin-table__status--pending': booking.status === 'PENDING',
                  'admin-table__status--cancelled': booking.status === 'CANCELLED',
                })}>
                  {booking.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* All users */}
      <div className="admin-section">
        <h2 className="admin-section__title">All users</h2>
        {!users?.length ? (
          <p className="admin-empty">No users found.</p>
        ) : (
          <div className="admin-table">
            <div className="admin-table__head admin-table__head--users">
              <span>Name</span>
              <span>Email</span>
              <span>Role</span>
              <span>Actions</span>
            </div>
            {users.map((user: any) => (
              <div key={user.id} className="admin-table__row admin-table__row--users">
                <span className="admin-table__name">{user.name}</span>
                <span className="admin-table__sub">{user.email}</span>
                <span className={clsx('admin-table__role', {
                  'admin-table__role--admin': user.role === 'ADMIN',
                  'admin-table__role--host': user.role === 'HOST',
                  'admin-table__role--guest': user.role === 'GUEST',
                })}>
                  {user.role}
                </span>
                <div className="admin-table__actions">
                  {user.role !== 'ADMIN' && (
                    <button
                      className="admin-btn admin-btn--ban"
                      onClick={() => {
                        if (confirm(`Ban ${user.name}?`)) banUser.mutate(user.id)
                      }}
                      disabled={banUser.isPending}
                    >
                      Ban
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}