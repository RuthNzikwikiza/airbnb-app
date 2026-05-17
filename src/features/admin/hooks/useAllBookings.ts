import { useQuery } from '@tanstack/react-query'
import { api } from '../../../lib/api'

export function useAllBookings() {
  return useQuery({
    queryKey: ['admin', 'bookings'],
    queryFn: () => api.get<any[]>('/api/v1/admin/bookings'),
    staleTime: 2 * 60 * 1000,
    refetchOnMount: true,
  })
}