import { useState } from 'react'
import { useMyBookings } from '../hooks/useMyBookings'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import { Spinner } from '../../../shared/components/Spinner'
import { Link } from 'react-router-dom'
import dayjs from 'dayjs'
import numeral from 'numeral'
import toast from 'react-hot-toast'
import clsx from 'clsx'
import type { Booking } from '../../../types'
import './MyBookingsPage.css'

export function MyBookingsPage() {
  const { data: bookings, isLoading } = useMyBookings()
  const queryClient = useQueryClient()
  const [rescheduleId, setRescheduleId] = useState<string | null>(null)
  const [newDates, setNewDates] = useState({ checkIn: '', checkOut: '' })
  const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'CONFIRMED' | 'CANCELLED'>('ALL')

  const cancelBooking = useMutation({
    mutationFn: (id: string) => api.delete(`/api/v1/bookings/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings', 'me'] })
      toast('Booking cancelled')
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const rescheduleBooking = useMutation({
    mutationFn: ({ id, checkIn, checkOut }: { id: string; checkIn: string; checkOut: string }) =>
      api.put(`/api/v1/bookings/${id}`, { checkIn, checkOut }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings', 'me'] })
      setRescheduleId(null)
      toast('Booking rescheduled!')
    },
    onError: (e: Error) => toast.error(e.message),
  })

  if (isLoading) return <Spinner />

  const filtered = filter === 'ALL' ? bookings ?? [] : (bookings ?? []).filter((b) => b.status === filter)

  return (
    <div className="bookings-page">
      <h1 className="bookings-title">My Bookings</h1>

      {/* Filter tabs */}
      <div className="bookings-filters">
        {(['ALL', 'PENDING', 'CONFIRMED', 'CANCELLED'] as const).map((f) => (
          <button key={f} className={clsx('bookings-filter-btn', { 'bookings-filter-btn--active': filter === f })} onClick={() => setFilter(f)}>
            {f}
            <span className="bookings-filter-count">
              {f === 'ALL' ? bookings?.length ?? 0 : bookings?.filter((b) => b.status === f).length ?? 0}
            </span>
          </button>
        ))}
      </div>

      {!filtered.length ? (
        <div className="bookings-empty">
          <p>No {filter !== 'ALL' ? filter.toLowerCase() : ''} bookings.</p>
          <Link to="/listings" className="bookings-empty__link">Browse listings →</Link>
        </div>
      ) : (
        <div className="bookings-list">
          {filtered.map((booking: Booking) => {
            const img = booking.listing?.photos?.[0]?.url ?? 'https://images.unsplash.com/photo-1493246507139-91e8fad9978e?w=400&h=260&fit=crop'
            const nights = dayjs(booking.checkOut).diff(dayjs(booking.checkIn), 'day')
            return (
              <div key={booking.id} className="booking-card">
                <img src={img} alt={booking.listing?.title} className="booking-card__img" />
                <div className="booking-card__info">
                  <h3 className="booking-card__title">{booking.listing?.title}</h3>
                  <p className="booking-card__location">{booking.listing?.location}</p>
                  <p className="booking-card__dates">
                    {dayjs(booking.checkIn).format('MMM D')} — {dayjs(booking.checkOut).format('MMM D, YYYY')}
                    <span className="booking-card__nights"> ({nights} nights)</span>
                  </p>
                  <p className="booking-card__price">Total: {numeral(booking.totalPrice).format('$0,0')}</p>
                  <span className={clsx('booking-card__status', {
                    'booking-card__status--confirmed': booking.status === 'CONFIRMED',
                    'booking-card__status--pending': booking.status === 'PENDING',
                    'booking-card__status--cancelled': booking.status === 'CANCELLED',
                  })}>
                    {booking.status}
                  </span>
                </div>
                {booking.status !== 'CANCELLED' && (
                  <div className="booking-card__actions">
                    <button className="booking-card__reschedule" onClick={() => setRescheduleId(booking.id)}>
                      Reschedule
                    </button>
                    <button className="booking-card__cancel" onClick={() => { if (confirm('Cancel this booking?')) cancelBooking.mutate(booking.id) }}>
                      Cancel
                    </button>
                  </div>
                )}

                {/* Reschedule form */}
                {rescheduleId === booking.id && (
                  <div className="booking-card__reschedule-form">
                    <h4>New dates</h4>
                    <div className="booking-card__date-row">
                      <div>
                        <label>Check-in</label>
                        <input type="date" value={newDates.checkIn} onChange={(e) => setNewDates(p => ({ ...p, checkIn: e.target.value }))} className="booking-card__date-input" min={dayjs().add(1, 'day').format('YYYY-MM-DD')} />
                      </div>
                      <div>
                        <label>Check-out</label>
                        <input type="date" value={newDates.checkOut} onChange={(e) => setNewDates(p => ({ ...p, checkOut: e.target.value }))} className="booking-card__date-input" />
                      </div>
                    </div>
                    <div className="booking-card__reschedule-actions">
                      <button className="booking-card__cancel-btn" onClick={() => setRescheduleId(null)}>Cancel</button>
                      <button
                        className="booking-card__confirm-btn"
                        onClick={() => rescheduleBooking.mutate({ id: booking.id, checkIn: newDates.checkIn, checkOut: newDates.checkOut })}
                        disabled={!newDates.checkIn || !newDates.checkOut || rescheduleBooking.isPending}
                      >
                        {rescheduleBooking.isPending ? 'Saving...' : 'Confirm'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}