import { Transition } from '@headlessui/react'
import { FaTimes } from 'react-icons/fa'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../auth/context/AuthContext'
import { useListings } from '../hooks/useListings'
import { useNavigate } from 'react-router-dom'
import { getSavedListingIds, removeSavedListingId } from '../../../lib/savedListingsStorage'
import numeral from 'numeral'
import './SavedListings.css'

const PLACEHOLDER_IMAGE = '/placeholder.svg'

interface SavedListingsProps {
  open: boolean
  onClose: () => void
}

export function SavedListings({ open, onClose }: SavedListingsProps) {
  const { user } = useAuth()
  const { data } = useListings()
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const { data: saved = [] } = useQuery<string[]>({
    queryKey: ['saved', user?.id],
    queryFn: () => getSavedListingIds(user?.id),
    staleTime: Infinity,
  })

  const savedListings = (data?.data ?? []).filter((l) => saved.includes(l.id))

  function handleRemoveSaved(id: string) {
    removeSavedListingId(id, user?.id)
    const updated = getSavedListingIds(user?.id)
    queryClient.setQueryData(['saved', user?.id], updated)
  }

  return (
    <Transition show={open}>
      <Transition.Child
        enter="transition-opacity duration-300" enterFrom="opacity-0" enterTo="opacity-100"
        leave="transition-opacity duration-200" leaveFrom="opacity-100" leaveTo="opacity-0"
      >
        <div className="saved-backdrop" onClick={onClose} />
      </Transition.Child>
      <Transition.Child
        enter="transition-transform duration-300" enterFrom="translate-x-full" enterTo="translate-x-0"
        leave="transition-transform duration-200" leaveFrom="translate-x-0" leaveTo="translate-x-full"
      >
        <div className="saved-panel">
          <div className="saved-panel__header">
            <h2>Saved Listings ({saved.length})</h2>
            <button className="saved-panel__close" onClick={onClose}><FaTimes /></button>
          </div>
          {savedListings.length === 0 ? (
            <div className="saved-panel__empty">
              <p>No saved listings yet</p>
              <p>Click the heart on any listing to save it.</p>
            </div>
          ) : (
            <div className="saved-panel__list">
              {savedListings.map((listing) => {
                const img = listing.photos?.[0]?.url ?? PLACEHOLDER_IMAGE
                return (
                  <div key={listing.id} className="saved-item" onClick={() => { navigate(`/listings/${listing.id}`); onClose() }}>
                    <img src={img} alt={listing.title} className="saved-item__img" />
                    <div className="saved-item__info">
                      <p className="saved-item__title">{listing.title}</p>
                      <p className="saved-item__location">{listing.location}</p>
                      <p className="saved-item__price">{numeral(listing.pricePerNight).format('$0,0')} / night</p>
                    </div>
                    <button className="saved-item__remove" onClick={(e) => { e.stopPropagation(); handleRemoveSaved(listing.id) }}>
                      <FaTimes />
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </Transition.Child>
    </Transition>
  )
}