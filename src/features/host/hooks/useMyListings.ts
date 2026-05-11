import { useQuery } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import type { Listing } from '../../../types'

export function useMyListings() {
  return useQuery({
    queryKey: ['host', 'listings'],
    queryFn: () => api.get<{ data: Listing[] }>('/api/v1/listings/my'),
    staleTime: 2 * 60 * 1000,
  })
}