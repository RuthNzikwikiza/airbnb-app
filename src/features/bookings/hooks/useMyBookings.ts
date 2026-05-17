import { useQuery } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import type { Booking } from '../../../types'

export function useMyBookings() {
  return useQuery({
    queryKey: ['bookings', 'me'],
    queryFn: () => api.get<Booking[]>('/api/v1/bookings'),
    staleTime: 0,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  })
}

export function getRemovedBookingIds(): string[] { return [] }
export function addRemovedBookingId(_id: string): void {}