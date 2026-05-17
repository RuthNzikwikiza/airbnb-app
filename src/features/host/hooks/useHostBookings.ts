import { useQuery } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import { useAuth } from '../../auth/context/AuthContext'
import type { Booking } from '../../../types'

/**
 * Hook to fetch bookings for the current user's listings (host bookings)
 */
export function useHostBookings() {
  const { user } = useAuth()

  return useQuery({
    queryKey: ['bookings', 'host', user?.id],
    queryFn: async () => {
      try {
        const allBookings = await api.get<Booking[]>('/api/v1/bookings?limit=500')
        return (allBookings ?? []).filter((booking) =>
          booking.listing?.hostId === user?.id || booking.listing?.host?.id === user?.id
        )
      } catch {
        return []
      }
    },
    enabled: !!user?.id && user.role === 'HOST',
    staleTime: 60 * 1000, // 1 minute
  })
}
