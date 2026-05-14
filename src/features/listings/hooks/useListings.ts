import { useQuery } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import type { Listing } from '../../../types'

interface ListingsResponse {
  data: Listing[]
  meta: { total: number; page: number; limit: number; totalPages: number }
}

interface SearchParams {
  search?: string
  type?: string
  minPrice?: number
  maxPrice?: number
  guests?: number
}

export function useListings(params?: SearchParams) {
  const query = new URLSearchParams()
  query.set('limit', '50')
  if (params?.search) query.set('search', params.search)
  if (params?.type) query.set('type', params.type)
  if (params?.minPrice !== undefined) query.set('minPrice', String(params.minPrice))
  if (params?.maxPrice !== undefined) query.set('maxPrice', String(params.maxPrice))
  if (params?.guests !== undefined) query.set('guests', String(params.guests))

  return useQuery({
    queryKey: ['listings', params],
    queryFn: () => api.get<ListingsResponse>(`/api/v1/listings?${query.toString()}`),
    staleTime: 3 * 60 * 1000,
    placeholderData: (prev) => prev, // keeps old data while fetching new — no white flash
  })
}