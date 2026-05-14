import { useQuery } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import type { Listing } from '../../../types'

export function useListing(id: string | undefined) {
  return useQuery({
    queryKey: ['listing', id],
    queryFn: () => api.get<Listing>(`/api/v1/listings/${id}`),
    enabled: !!id,
    staleTime: 3 * 60 * 1000,
  })
}