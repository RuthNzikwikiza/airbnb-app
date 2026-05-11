import { useMyBookings } from '../hooks/useMyBookings'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import { Spinner } from '../../../shared/components/Spinner'
import { Link } from 'react-router-dom'
import dayjs from 'dayjs'
import numeral from 'numeral'
import toast from 'react-hot-toast'
import clsx from 'clsx'
import './MyBookingsPage.css'

export function MyBookingsPage() {
  const { data: bookings, isLoading, isError } = useMyBookings()
  const queryClient = useQueryClient()

  const cancelBooking = useMutation({
    mutationFn: (id: string) => api.delete(`/api/v1/bookings/${id}`),
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey: ['bookings', 'me'] })
      const previous = queryClient.getQueryData(['bookings', 'me'])
      queryClient.setQueryData<any[]>(['bookings', 'me'], (old = []) =>
        old.filter((b) => b.id !== id)
      )
      return { previous }
    },
    onError: (_err, _id, context) => {
      queryClient.setQueryData(['bookings', 'me'], context?.previous)
      toast.error('Failed to cancel booking')
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings', 'me'] })
    },
    onSuccess: () => toast('Booking cancelled'),
  })

  if (isLoading) return <Spinner />
  if (isError) return <div className="bookings-error">Failed to load bookings.</div>

  return (
    <div className="bookings-page">
      <h1 className="bookings-title">My Bookings</h1>

      {!bookings?.length ? (
        <div className="bookings-empty">
          <p>You haven't made any bookings yet.</p>
          <Link to="/listings" className="bookings-empty__link">Browse listings →</Link>
        </div>
      ) : (
        <div className="bookings-list">
          {bookings.map((booking) => (
            <div key={booking.id} className="booking-card">
              <img
                src={booking.listing.img}
                alt={booking.listing.title}
                className="booking-card__img"
              />
              <div className="booking-card__info">
                <h3 className="booking-card__title">{booking.listing.title}</h3>
                <p className="booking-card__location">{booking.listing.location}</p>
                <p className="booking-card__dates">
                  {dayjs(booking.checkIn).format('MMM D')} — {dayjs(booking.checkOut).format('MMM D, YYYY')}
                </p>
                <p className="booking-card__price">
                  Total: {numeral(booking.totalPrice).format('$0,0')}
                </p>
                <span className={clsx('booking-card__status', {
                  'booking-card__status--confirmed': booking.status === 'CONFIRMED',
                  'booking-card__status--pending': booking.status === 'PENDING',
                  'booking-card__status--cancelled': booking.status === 'CANCELLED',
                })}>
                  {booking.status}
                </span>
              </div>
              {booking.status !== 'CANCELLED' && (
                <button
                  className="booking-card__cancel"
                  onClick={() => cancelBooking.mutate(booking.id)}
                  disabled={cancelBooking.isPending}
                >
                  Cancel
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}