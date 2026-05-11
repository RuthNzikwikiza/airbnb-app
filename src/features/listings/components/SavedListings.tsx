import { Transition } from '@headlessui/react'
import { FaTimes } from 'react-icons/fa'
import { useStore } from '../../../store/StoreContext'
import { useFavorites } from '../hooks/useFavorites'
import numeral from 'numeral'
import './SavedListings.css'

interface SavedListingsProps {
  open: boolean
  onClose: () => void
}

export function SavedListings({ open, onClose }: SavedListingsProps) {
  const { state } = useStore()
  const { toggle } = useFavorites()
  const savedListings = state.listings.filter((l) => state.saved.includes(l.id))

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
            <h2>Saved Listings</h2>
            <button className="saved-panel__close" onClick={onClose}><FaTimes /></button>
          </div>
          {savedListings.length === 0 ? (
            <div className="saved-panel__empty">
              <p>No saved listings yet</p>
              <p>Click the heart on any listing to save it.</p>
            </div>
          ) : (
            <div className="saved-panel__list">
              {savedListings.map((listing) => (
                <div key={listing.id} className="saved-item">
                  <img src={listing.img} alt={listing.title} className="saved-item__img" />
                  <div className="saved-item__info">
                    <p className="saved-item__title">{listing.title}</p>
                    <p className="saved-item__location">{listing.location}</p>
                    <p className="saved-item__price">{numeral(listing.price).format('$0,0')} / night</p>
                  </div>
                  <button className="saved-item__remove" onClick={() => toggle(listing.id, listing.title)}>
                    <FaTimes />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </Transition.Child>
    </Transition>
  )
}