import { useQuery } from '@tanstack/react-query'
import { api } from '../../../lib/api'

interface AdminStats {
  totalUsers: number
  totalListings: number
  totalBookings: number
  totalRevenue: number
}

export function useAdminStats() {
  return useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: () => api.get<AdminStats>('/api/v1/admin/stats'),
    staleTime: 2 * 60 * 1000,
  })
}