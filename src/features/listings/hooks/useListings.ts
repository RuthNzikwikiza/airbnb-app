import { useQuery } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import type { Listing } from '../../../types'

interface ListingsResponse {
  data: Listing[]
  meta: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

export function useListings() {
  return useQuery({
    queryKey: ['listings'],
    queryFn: () => api.get<ListingsResponse>('/api/v1/listings?limit=50'),
    staleTime: 5 * 60 * 1000, 
  })
}