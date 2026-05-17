import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { useListings } from '../../listings/hooks/useListings'
import { useMyBookings, addRemovedBookingId } from '../../bookings/hooks/useMyBookings'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import { getSavedListingIds } from '../../../lib/savedListingsStorage'
import { Link, useNavigate } from 'react-router-dom'
import { Spinner } from '../../../shared/components/Spinner'
import numeral from 'numeral'
import dayjs from 'dayjs'
import clsx from 'clsx'
import toast from 'react-hot-toast'
import type { Booking } from '../../../types'
import './DashboardPage.css'

const PLACEHOLDER_IMAGE = '/placeholder.svg'

export function DashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isHost = user?.role === 'HOST'

  const [bookingFilter, setBookingFilter] = useState<'ALL' | 'PENDING' | 'CONFIRMED' | 'CANCELLED'>('ALL')
  const [rescheduleId, setRescheduleId] = useState<string | null>(null)
  const [newDates, setNewDates] = useState({ checkIn: '', checkOut: '' })

  const { data: listingsData, isLoading: listingsLoading } = useListings()
  const allListings = listingsData?.data ?? []
  const myListings = allListings.filter((l) => l.hostId === user?.id)
  const { data: bookings, isLoading: bookingsLoading, refetch: refetchBookings } = useMyBookings()
   useEffect(() => { refetchBookings() }, [])
  const cancelBooking = useMutation({
    mutationFn: (id: string) => api.delete(`/api/v1/bookings/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings', 'me'], exact: true })
      toast('Booking cancelled')
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const rescheduleBooking = useMutation({
    mutationFn: ({ id, checkIn, checkOut }: { id: string; checkIn: string; checkOut: string }) =>
      api.put(`/api/v1/bookings/${id}`, { checkIn, checkOut }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings', 'me'], exact: true })
      setRescheduleId(null)
      toast('Booking rescheduled!')
    },
    onError: (e: Error) => toast.error(e.message),
  })

  // Confirm handled on host dashboard; not needed here for the guest dashboard view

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
      queryClient.setQueryData<Booking[] | undefined>(['bookings', 'me'], (old) =>
        old?.filter((booking) => booking.id !== deletedId)
      )
      toast('Cancelled booking removed')
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const deleteListing = useMutation({
    mutationFn: (id: string) => api.delete(`/api/v1/listings/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['listings'] })
      toast('Listing deleted')
    },
    onError: (e: Error) => toast.error(e.message),
  })

  if (listingsLoading || bookingsLoading) return <Spinner />

  const filteredBookings = bookingFilter === 'ALL'
    ? bookings ?? []
    : (bookings ?? []).filter(b => b.status === bookingFilter)

  const avgPrice = myListings.length
    ? myListings.reduce((s, l) => s + l.pricePerNight, 0) / myListings.length
    : 0

  // Count superhost listings (rating >= 4.7)
  // Note: Requires listing.rating to be populated from backend
  // or calculate from reviews if rating is null
  const superhostCount = myListings.filter(l => {
    if (l.rating && l.rating >= 4.7) return true
    // Fallback: Mark as superhost if it has the superhost property set
    return (l as any).superhost === true
  }).length

  // ── HOST ──
  if (isHost) return (
    <div className="dashboard">
      <div className="dashboard__header">
        <h1 className="dashboard__title">Welcome back, {user?.name}</h1>
        <p className="dashboard__subtitle">Manage your listings and bookings</p>
      </div>

      <div className="dashboard__stats">
        <div className="dashboard__stat">
          <p className="dashboard__stat-value">{myListings.length}</p>
          <p className="dashboard__stat-label">My listings</p>
        </div>
        <div className="dashboard__stat">
          <p className="dashboard__stat-value">{superhostCount}</p>
          <p className="dashboard__stat-label">Superhost listings</p>
        </div>
        <div className="dashboard__stat">
          <p className="dashboard__stat-value">{numeral(avgPrice).format('$0,0')}</p>
          <p className="dashboard__stat-label">Avg price/night</p>
        </div>
        <div className="dashboard__stat">
          <p className="dashboard__stat-value">{bookings?.length ?? 0}</p>
          <p className="dashboard__stat-label">My bookings</p>
        </div>
      </div>

      <div className="dashboard__section">
        <div className="dashboard__section-header">
          <h2 className="dashboard__section-title">My listings</h2>
          <Link to="/host/create" className="dashboard__add-btn">+ Add new listing</Link>
        </div>
        {myListings.length === 0 ? (
          <div className="dashboard__empty">
            <p>No listings yet.</p>
            <Link to="/host/create" className="dashboard__link">Create your first listing →</Link>
          </div>
        ) : (
          <div className="dashboard__my-listings">
            {myListings.map((listing) => {
              const img = listing.photos?.[0]?.url ?? PLACEHOLDER_IMAGE
              return (
                <div key={listing.id} className="dashboard__my-listing-card">
                  <img src={img} alt={listing.title} className="dashboard__my-listing-img" />
                  <div className="dashboard__my-listing-info">
                    <p className="dashboard__my-listing-title">{listing.title}</p>
                    <p className="dashboard__my-listing-sub">{listing.location} · {listing.type}</p>
                    <p className="dashboard__my-listing-price">{numeral(listing.pricePerNight).format('$0,0')}/night</p>
                    {listing.rating != null && (
                      <p className="dashboard__my-listing-rating">
                        ⭐ {listing.rating.toFixed(1)}
                        {listing.rating >= 4.7 && <span className="dashboard__superhost-badge"> 🏅 Superhost</span>}
                      </p>
                    )}
                  </div>
                  <div className="dashboard__my-listing-actions">
                    <button className="dashboard__btn-view" onClick={() => navigate(`/listings/${listing.id}`)}>View</button>
                    <button className="dashboard__btn-edit" onClick={() => navigate(`/host/edit/${listing.id}`)}>Edit</button>
                    <button className="dashboard__btn-delete" onClick={() => { if (confirm('Delete?')) deleteListing.mutate(listing.id) }}>Delete</button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="dashboard__section">
        <h2 className="dashboard__section-title">Bookings on my listings</h2>
        <div className="dashboard__booking-filters">
          {(['ALL', 'PENDING', 'CONFIRMED', 'CANCELLED'] as const).map(f => (
            <button key={f} className={clsx('dashboard__filter-btn', { 'dashboard__filter-btn--active': bookingFilter === f })} onClick={() => setBookingFilter(f)}>{f}</button>
          ))}
        </div>
        {filteredBookings.length === 0 ? (
          <div className="dashboard__empty"><p>No bookings yet.</p></div>
        ) : (
          <div className="dashboard__bookings-list">
            {filteredBookings.map((booking) => {
              const img = booking.listing?.photos?.[0]?.url ?? PLACEHOLDER_IMAGE
              const nights = dayjs(booking.checkOut).diff(dayjs(booking.checkIn), 'day')
              return (
                <div key={booking.id} className="dashboard__booking-card">
                  <img src={img} alt="" className="dashboard__booking-img" onClick={() => navigate(`/listings/${booking.listingId}`)} style={{ cursor: 'pointer' }} />
                  <div className="dashboard__booking-info">
                    <p className="dashboard__booking-title">{booking.listing?.title ?? 'Your listing'}</p>
                    <p className="dashboard__booking-sub">Guest: {(booking as any).guest?.name ?? 'Guest'}</p>
                    <p className="dashboard__booking-dates"> {dayjs(booking.checkIn).format('MMM D')} — {dayjs(booking.checkOut).format('MMM D, YYYY')} ({nights} nights)</p>
                    <p className="dashboard__booking-price">{numeral(booking.totalPrice).format('$0,0')}</p>
                    <span className={clsx('dashboard__booking-status', {
                      'dashboard__booking-status--pending': booking.status === 'PENDING',
                      'dashboard__booking-status--confirmed': booking.status === 'CONFIRMED',
                      'dashboard__booking-status--cancelled': booking.status === 'CANCELLED',
                    })}>{booking.status}</span>
                  </div>
                  {booking.status !== 'CANCELLED' ? (
                    <button className="dashboard__btn-delete" onClick={() => { if (confirm('Cancel?')) cancelBooking.mutate(booking.id) }}>Cancel</button>
                  ) : (
                    <button className="dashboard__btn-delete" onClick={() => { if (confirm('Delete this cancelled booking?')) deleteBooking.mutate(booking.id) }}>Delete</button>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )

  // ── GUEST ──
  const savedIds: string[] = getSavedListingIds(user?.id)
  const savedListings = allListings.filter(l => savedIds.includes(l.id))

  return (
    <div className="dashboard">
      <div className="dashboard__header">
        <h1 className="dashboard__title">Welcome back, {user?.name}</h1>
        <p className="dashboard__subtitle">Track your bookings and saved listings</p>
      </div>

      <div className="dashboard__stats">
        <div className="dashboard__stat">
          <p className="dashboard__stat-value">{bookings?.length ?? 0}</p>
          <p className="dashboard__stat-label">Total bookings</p>
        </div>
        <div className="dashboard__stat dashboard__stat--pending">
          <p className="dashboard__stat-value">{bookings?.filter(b => b.status === 'PENDING').length ?? 0}</p>
          <p className="dashboard__stat-label">Pending</p>
        </div>
        <div className="dashboard__stat dashboard__stat--confirmed">
          <p className="dashboard__stat-value">{bookings?.filter(b => b.status === 'CONFIRMED').length ?? 0}</p>
          <p className="dashboard__stat-label">Confirmed</p>
        </div>
        <div className="dashboard__stat dashboard__stat--cancelled">
          <p className="dashboard__stat-value">{bookings?.filter(b => b.status === 'CANCELLED').length ?? 0}</p>
          <p className="dashboard__stat-label">Cancelled</p>
        </div>
      </div>

      <div className="dashboard__section">
        <h2 className="dashboard__section-title">My bookings</h2>
        <div className="dashboard__booking-filters">
          {(['ALL', 'PENDING', 'CONFIRMED', 'CANCELLED'] as const).map(f => (
            <button key={f} className={clsx('dashboard__filter-btn', { 'dashboard__filter-btn--active': bookingFilter === f })} onClick={() => setBookingFilter(f)}>{f}</button>
          ))}
        </div>
        {filteredBookings.length === 0 ? (
          <div className="dashboard__empty">
            <p>No bookings.</p>
            <Link to="/listings" className="dashboard__link">Browse listings →</Link>
          </div>
        ) : (
          <div className="dashboard__bookings-list">
            {filteredBookings.map((booking) => {
              const img = booking.listing?.photos?.[0]?.url ?? PLACEHOLDER_IMAGE
              const nights = dayjs(booking.checkOut).diff(dayjs(booking.checkIn), 'day')
              return (
                <div key={booking.id} className="dashboard__booking-card">
                  <img src={img} alt="" className="dashboard__booking-img" onClick={() => navigate(`/listings/${booking.listingId}`)} style={{ cursor: 'pointer' }} />
                  <div className="dashboard__booking-info">
                    <p className="dashboard__booking-title">{booking.listing?.title ?? 'Listing'}</p>
                    <p className="dashboard__booking-sub">{booking.listing?.location}</p>
                    <p className="dashboard__booking-dates">{dayjs(booking.checkIn).format('MMM D')} — {dayjs(booking.checkOut).format('MMM D, YYYY')} ({nights} nights)</p>
                    <p className="dashboard__booking-price">{numeral(booking.totalPrice).format('$0,0')}</p>
                    <span className={clsx('dashboard__booking-status', {
                      'dashboard__booking-status--pending': booking.status === 'PENDING',
                      'dashboard__booking-status--confirmed': booking.status === 'CONFIRMED',
                      'dashboard__booking-status--cancelled': booking.status === 'CANCELLED',
                    })}>{booking.status}</span>
                  </div>
                  <div className="dashboard__booking-actions">
                    <button className="dashboard__btn-view" onClick={() => navigate(`/listings/${booking.listingId}`)}>View</button>
                    {booking.status !== 'CANCELLED' ? (
                      <>
                        <button className="dashboard__btn-edit" onClick={() => { setRescheduleId(booking.id); setNewDates({ checkIn: booking.checkIn.split('T')[0], checkOut: booking.checkOut.split('T')[0] }) }}>Reschedule</button>
                        <button className="dashboard__btn-delete" onClick={() => { if (confirm('Cancel?')) cancelBooking.mutate(booking.id) }}>Cancel</button>
                      </>
                    ) : (
                      <>
                        <button className="dashboard__btn-view" onClick={() => navigate(`/listings/${booking.listingId}/book`)}>Rebook</button>
                        <button className="dashboard__btn-delete" onClick={() => { if (confirm('Delete this cancelled booking?')) deleteBooking.mutate(booking.id) }}>Delete</button>
                      </>
                    )}
                  </div>
                  {rescheduleId === booking.id && (
                    <div className="dashboard__reschedule">
                      <h4>New dates</h4>
                      <div className="dashboard__reschedule-row">
                        <div>
                          <label>Check-in</label>
                          <input type="date" value={newDates.checkIn} onChange={e => setNewDates(p => ({ ...p, checkIn: e.target.value }))} className="dashboard__date-input" min={dayjs().add(1,'day').format('YYYY-MM-DD')} />
                        </div>
                        <div>
                          <label>Check-out</label>
                          <input type="date" value={newDates.checkOut} onChange={e => setNewDates(p => ({ ...p, checkOut: e.target.value }))} className="dashboard__date-input" />
                        </div>
                      </div>
                      <div className="dashboard__reschedule-actions">
                        <button className="dashboard__btn-view" onClick={() => setRescheduleId(null)}>Cancel</button>
                        <button className="dashboard__btn-edit" disabled={!newDates.checkIn || !newDates.checkOut} onClick={() => rescheduleBooking.mutate({ id: booking.id, checkIn: newDates.checkIn, checkOut: newDates.checkOut })}>Confirm</button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {savedListings.length > 0 && (
        <div className="dashboard__section">
          <h2 className="dashboard__section-title">Saved listings ({savedListings.length})</h2>
          <div className="dashboard__saved-grid">
            {savedListings.map((listing) => {
              const img = listing.photos?.[0]?.url ?? PLACEHOLDER_IMAGE
              return (
                <Link key={listing.id} to={`/listings/${listing.id}`} className="dashboard__saved-card">
                  <img src={img} alt={listing.title} className="dashboard__saved-img" />
                  <div className="dashboard__saved-info">
                    <p className="dashboard__saved-title">{listing.title}</p>
                    <p className="dashboard__saved-location">{listing.location}</p>
                    <p className="dashboard__saved-price">{numeral(listing.pricePerNight).format('$0,0')}/night</p>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}