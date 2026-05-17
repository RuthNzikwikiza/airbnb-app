import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useListings } from '../hooks/useListings'
import { useAuth } from '../../auth/context/AuthContext'
import { ListingCard } from '../components/ListingCard'
import { SearchBar } from '../components/SearchBar'
import { SavedListings } from '../components/SavedListings'
import { Spinner } from '../../../shared/components/Spinner'
import { FaThLarge, FaList, FaHeart } from 'react-icons/fa'
import { useQuery } from '@tanstack/react-query'
import { getSavedListingIds } from '../../../lib/savedListingsStorage'
import clsx from 'clsx'
import './ListingsPage.css'

interface SearchParams {
  search: string
  type: string
  minPrice: number | undefined
  maxPrice: number | undefined
  guests: number | undefined
}

export function ListingsPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [gridView, setGridView] = useState(true)
  const [panelOpen, setPanelOpen] = useState(false)
  const [searchParams, setSearchParams] = useState<SearchParams>({
    search: '', type: '', minPrice: undefined, maxPrice: undefined, guests: undefined,
  })

  const { data, isLoading, isError, error, refetch, isFetching } = useListings(searchParams)
  const listings = data?.data ?? []

  const hasActiveFilters = Boolean(
    searchParams.search || searchParams.type || searchParams.minPrice !== undefined || searchParams.maxPrice !== undefined || searchParams.guests !== undefined
  )

  const { data: saved = [] } = useQuery<string[]>({
    queryKey: ['saved', user?.id],
    queryFn: () => getSavedListingIds(user?.id),
    staleTime: Infinity,
  })

  const handleSearch = useCallback((params: SearchParams) => {
    setSearchParams(params)
  }, [])

  if (isLoading && !data) return <Spinner />

  if (isError) return (
    <div className="listings-error">
      <p className="listings-error__icon"></p>
      <h3>Failed to load listings</h3>
      <p>{(error as Error).message}</p>
      <button className="listings-error__btn" onClick={() => refetch()}>Try again</button>
    </div>
  )

  return (
    <div className="listings-page">
      {isFetching && !isLoading && (
        <div className="listings-refetching">{hasActiveFilters ? 'Searching...' : 'Refreshing...'}</div>
      )}

      <div className="listings-header">
        <div className="listings-header__top">
          <div className="listings-header__controls">
            <SearchBar onSearch={handleSearch} />
            <button className="saved-badge-btn" onClick={() => setPanelOpen(true)}>
              <div className={`saved-badge ${saved.length === 0 ? 'saved-badge--empty' : ''}`}>
                <FaHeart className="saved-badge__icon" />
                <span>{saved.length} saved</span>
              </div>
            </button>
          </div>
        </div>

        <div className="listings-filter-bar">
          <p className="listings-count">
            <strong>{listings.length}</strong> listings found
          </p>
          <div className="listings-view-toggle">
            <button
              className={clsx('view-btn', { 'view-btn--active': gridView })}
              onClick={() => setGridView(true)}
            >
              <FaThLarge />
            </button>
            <button
              className={clsx('view-btn', { 'view-btn--active': !gridView })}
              onClick={() => setGridView(false)}
            >
              <FaList />
            </button>
          </div>
        </div>
      </div>

      {listings.length === 0 ? (
        <div className="listings-empty">
          <p className="listings-empty__icon">🔍</p>
          <h3>No listings found</h3>
          <p>Try different search terms or clear filters.</p>
        </div>
      ) : (
        <div className={clsx('listings-grid', { 'listings-grid--list': !gridView })}>
          {listings.map((listing) => (
            <div key={listing.id} onClick={() => navigate(`/listings/${listing.id}`)}>
              <ListingCard listing={listing} />
            </div>
          ))}
        </div>
      )}

      <SavedListings open={panelOpen} onClose={() => setPanelOpen(false)} />
    </div>
  )
}