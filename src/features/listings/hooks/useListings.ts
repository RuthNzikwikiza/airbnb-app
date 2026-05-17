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

function filterListings(listings: Listing[], params?: SearchParams) {
  if (!params) return listings

  return listings.filter((listing) => {
    if (params.search) {
      const query = params.search.trim().toLowerCase()
      const searchable = [listing.title, listing.location, listing.description, listing.type]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      if (!searchable.includes(query)) {
        return false
      }
    }

    if (params.type && listing.type.toLowerCase() !== params.type.toLowerCase()) {
      return false
    }

    if (params.minPrice !== undefined && listing.pricePerNight < params.minPrice) {
      return false
    }

    if (params.maxPrice !== undefined && listing.pricePerNight > params.maxPrice) {
      return false
    }

    if (params.guests !== undefined && listing.guests < params.guests) {
      return false
    }

    return true
  })
}

export function useListings(params?: SearchParams) {
  return useQuery({
    queryKey: ['listings', params],
    queryFn: async () => {
      const response = await api.get<ListingsResponse | Listing[]>('/api/v1/listings?limit=50')
      const listings = Array.isArray((response as any).data)
        ? (response as any).data
        : (response as any).data ?? response
      const filtered = filterListings(listings as Listing[], params)
      const meta = (response as any).meta ?? { total: listings.length, page: 1, limit: listings.length, totalPages: 1 }

      return {
        data: filtered,
        meta: {
          ...meta,
          total: filtered.length,
          page: 1,
          totalPages: 1,
        },
      }
    },
    staleTime: 3 * 60 * 1000,
    placeholderData: (prev) => prev, // keeps old data while fetching new — no white flash
  })
}