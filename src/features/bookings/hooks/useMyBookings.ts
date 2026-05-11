import { useQuery } from '@tanstack/react-query'
import { api } from '../../../lib/api'

interface Booking {
  id: string
  checkIn: string
  checkOut: string
  totalPrice: number
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED'
  listing: {
    id: number
    title: string
    location: string
    img: string
    pricePerNight: number
  }
}

export function useMyBookings() {
  return useQuery({
    queryKey: ['bookings', 'me'],
    queryFn: () => api.get<Booking[]>('/api/v1/bookings'),
    staleTime: 2 * 60 * 1000,
  })
}