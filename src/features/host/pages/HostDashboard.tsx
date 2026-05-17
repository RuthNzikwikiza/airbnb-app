import { useMyListings } from '../hooks/useMyListings'
import { useHostBookings } from '../hooks/useHostBookings'
import { useDeleteListing } from '../hooks/useDeleteListing'
import { addRemovedBookingId } from '../../bookings/hooks/useMyBookings'
import { useAuth } from '../../auth/context/AuthContext'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import { Link } from 'react-router-dom'
import { Spinner } from '../../../shared/components/Spinner'
import numeral from 'numeral'
import dayjs from 'dayjs'
import clsx from 'clsx'
import toast from 'react-hot-toast'
import './HostDashboard.css'

export function HostDashboard() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const { data, isLoading, isError } = useMyListings()
  const { data: hostBookings = [], isLoading: bookingsLoading } = useHostBookings()
  const deleteListing = useDeleteListing()

  const confirmBooking = useMutation({
    mutationFn: (id: string) => api.put(`/api/v1/bookings/${id}`, { status: 'CONFIRMED' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings', 'host', user?.id], exact: true })
      toast('Booking confirmed')
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const cancelBooking = useMutation({
    mutationFn: (id: string) => api.delete(`/api/v1/bookings/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings', 'host', user?.id], exact: true })
      toast('Booking cancelled')
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const deleteBooking = useMutation<string, Error, string>({
    mutationFn: async (id: string) => {
      try {
        await api.delete(`/api/v1/bookings/${id}`)
        return id
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        if (message.toLowerCase().includes('cancel')) {
          return id
        }
        throw error
      }
    },
    onSuccess: (deletedId) => {
      addRemovedBookingId(deletedId)
      queryClient.setQueryData<any>(['bookings', 'host', user?.id], (old: any) =>
        (old as any[] | undefined)?.filter((booking) => booking.id !== deletedId)
      )
      toast('Cancelled booking removed')
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const listings = data?.data ?? []

  if (isLoading || bookingsLoading) return <Spinner />
  if (isError) return <div className="host-error">Failed to load your listings.</div>

  return (
    <div className="host-dashboard">
      <div className="host-dashboard__header">
        <div>
          <h1 className="host-dashboard__title">Host Dashboard</h1>
          <p className="host-dashboard__subtitle">Welcome, {user?.name}</p>
        </div>
        <Link to="/host/create" className="host-dashboard__create-btn">
          + New Listing
        </Link>
      </div>

      {/* Stats */}
      <div className="host-stats">
        <div className="host-stat">
          <p className="host-stat__value">{listings.length}</p>
          <p className="host-stat__label">Your listings</p>
        </div>
        <div className="host-stat">
          <p className="host-stat__value">
            {listings.length}
          </p>
          <p className="host-stat__label">Available</p>
        </div>
        <div className="host-stat">
          <p className="host-stat__value">
            {hostBookings.filter(b => b.status === 'CONFIRMED').length}
          </p>
          <p className="host-stat__label">Booked</p>
        </div>
        <div className="host-stat">
          <p className="host-stat__value">
            {numeral(
              listings.reduce((sum, l) => sum + l.pricePerNight, 0)
            ).format('$0,0')}
          </p>
          <p className="host-stat__label">Total value</p>
        </div>
      </div>

      <div className="host-bookings">
        <h2 className="host-bookings__title">Bookings on your listings</h2>
        {hostBookings.length === 0 ? (
          <div className="host-empty"><p>No bookings for your listings yet.</p></div>
        ) : (
          <div className="host-bookings__list">
            {hostBookings.map((booking: any) => {
              const nights = dayjs(booking.checkOut).diff(dayjs(booking.checkIn), 'day')
              return (
                <div key={booking.id} className="host-booking-card">
                  <div>
                    <p className="host-booking-title">{booking.listing?.title ?? 'Booking'}</p>
                    <p className="host-booking-sub">Guest: {booking.guest?.name ?? 'Guest'}</p>
                    <p className="host-booking-dates">{dayjs(booking.checkIn).format('MMM D')} — {dayjs(booking.checkOut).format('MMM D, YYYY')} ({nights} nights)</p>
                    <p className="host-booking-price">{numeral(booking.totalPrice).format('$0,0')}</p>
                  </div>
                  <div className="host-booking-actions">
                    {booking.status === 'PENDING' && (
                      <button className="host-table__edit" onClick={() => confirmBooking.mutate(booking.id)} disabled={confirmBooking.isPending}>Confirm</button>
                    )}
                    {booking.status !== 'CANCELLED' && (
                      <button className="host-table__delete" onClick={() => { if (confirm('Cancel this booking?')) cancelBooking.mutate(booking.id) }} disabled={cancelBooking.isPending}>Cancel</button>
                    )}
                    {booking.status === 'CANCELLED' && (
                      <button className="host-table__delete" onClick={() => { if (confirm('Delete this cancelled booking?')) deleteBooking.mutate(booking.id) }} disabled={deleteBooking.isPending}>Delete</button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Listings table */}
      {listings.length === 0 ? (
        <div className="host-empty">
          <p>You haven't created any listings yet.</p>
          <Link to="/host/create" className="host-empty__link">
            Create your first listing →
          </Link>
        </div>
      ) : (
        <div className="host-listings">
          <h2 className="host-listings__title">Your listings</h2>
          <div className="host-table">
            <div className="host-table__head">
              <span>Listing</span>
              <span>Price</span>
              <span>Status</span>
              <span>Actions</span>
            </div>
            {listings.map((listing) => (
              <div key={listing.id} className="host-table__row">
                <div className="host-table__listing">
                  <img
                    src={listing.photos?.[0]?.url ?? '/placeholder.svg'}
                    alt={listing.title}
                    className="host-table__img"
                  />
                  <div>
                    <p className="host-table__name">{listing.title}</p>
                    <p className="host-table__location">{listing.location}</p>
                  </div>
                </div>
                <span className="host-table__price">
                  {numeral(listing.pricePerNight).format('$0,0')}
                  <small>/night</small>
                </span>
                <span className={clsx('host-table__status', {
                  'host-table__status--available': true,
                  'host-table__status--booked': false,
                })}>
                  Available
                </span>
                <div className="host-table__actions">
                  <Link
                    to={`/host/edit/${listing.id}`}
                    className="host-table__edit"
                  >
                    Edit
                  </Link>
                  <button
                    className="host-table__delete"
                    onClick={() => {
                      if (confirm('Delete this listing?')) {
                        deleteListing.mutate(Number(listing.id))
                      }
                    }}
                    disabled={deleteListing.isPending}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}