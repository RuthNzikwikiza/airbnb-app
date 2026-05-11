import { useState, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useListings } from '../hooks/useListings'
import { ListingCard } from '../components/ListingCard'
import { SearchBar } from '../components/SearchBar'
import { SavedBadge } from '../components/SavedBadge'
import { SavedListings } from '../components/SavedListings'
import { Spinner } from '../../../shared/components/Spinner'
import { useStore } from '../../../store/StoreContext'
import { FaThLarge, FaList } from 'react-icons/fa'
import clsx from 'clsx'
import './ListingsPage.css'

export function ListingsPage() {
  const { data, isLoading, isError, isFetching, error, refetch } = useListings()
  const { state, dispatch } = useStore()
  const navigate = useNavigate()

  const [gridView, setGridView] = useState<boolean>(true)
  const [panelOpen, setPanelOpen] = useState<boolean>(false)
  const listings = data?.data ?? []

  const filtered = useMemo(() => {
    const q = state.filter.toLowerCase()
    return listings.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.location.toLowerCase().includes(q)
    )
  }, [listings, state.filter])

  const handleNavigate = useCallback((id: number) => {
    navigate(`/listings/${id}`)
  }, [navigate])

  function handleReset() {
    dispatch({ type: 'RESET' })
  }

  if (isLoading) return <Spinner />

  if (isError) return (
    <div className="listings-error">
      <p className="listings-error__icon">⚠️</p>
      <h3>Failed to load listings</h3>
      <p>{(error as Error).message}</p>
      <button className="listings-error__btn" onClick={() => refetch()}>
        Try again
      </button>
    </div>
  )

  return (
    <div className="listings-page">
      {isFetching && (
        <div className="listings-refetching">Refreshing listings...</div>
      )}

      <div className="listings-header">
        <div className="listings-header__top">
          <div className="listings-header__controls">
            <SearchBar />
            <button className="saved-badge-btn" onClick={() => setPanelOpen(true)}>
              <SavedBadge />
            </button>
          </div>
        </div>
        <div className="listings-filter-bar">
          <div className="listings-filter-bar__left">
            <p className="listings-count">
              <strong>{filtered.length}</strong> listings found
            </p>
            {state.filter && (
              <button className="listings-reset" onClick={handleReset}>Clear</button>
            )}
          </div>
          <div className="listings-view-toggle">
            <button className={clsx('view-btn', { 'view-btn--active': gridView })} onClick={() => setGridView(true)}>
              <FaThLarge />
            </button>
            <button className={clsx('view-btn', { 'view-btn--active': !gridView })} onClick={() => setGridView(false)}>
              <FaList />
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="listings-empty">
          <p className="listings-empty__icon">🔍</p>
          <h3>No listings found</h3>
          <p>Try a different search term.</p>
        </div>
      ) : (
        <div className={clsx('listings-grid', { 'listings-grid--list': !gridView })}>
          {filtered.map((listing) => (
            <div key={listing.id} onClick={() => handleNavigate(listing.id)} className="listings-card-wrap">
              <ListingCard listing={listing} />
            </div>
          ))}
        </div>
      )}

      <SavedListings open={panelOpen} onClose={() => setPanelOpen(false)} />
    </div>
  )
}