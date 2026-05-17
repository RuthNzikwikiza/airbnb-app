import { useQuery } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import type { Listing } from '../../../types'

export function useListing(id: string | undefined) {
  return useQuery({
    queryKey: ['listing', id],
    queryFn: async () => {
      const response = await api.get<Listing | { data: Listing }>(`/api/v1/listings/${id}`)
      return (response as any).data ?? response
    },
    enabled: !!id,
    staleTime: 3 * 60 * 1000,
  })
}