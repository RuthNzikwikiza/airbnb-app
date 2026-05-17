import { useQuery } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import { useAuth } from '../../auth/context/AuthContext'
import type { Listing } from '../../../types'

export function useMyListings() {
  const { user } = useAuth()

  return useQuery({
    queryKey: ['host', 'listings', user?.id],
    queryFn: async () => {
      try {
        const allListings = await api.get<{ data: Listing[] }>('/api/v1/listings?limit=500')
        const hostListings = allListings.data?.filter(
          (l) => l.hostId === user?.id || l.host?.id === user?.id
        ) ?? []
        if (hostListings.length > 0) {
          return { data: hostListings }
        }
        return await api.get<{ data: Listing[] }>('/api/v1/listings/my')
      } catch {
        return { data: [] }
      }
    },
    enabled: !!user?.id,
    staleTime: 2 * 60 * 1000,
  })
}