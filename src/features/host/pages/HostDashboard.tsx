import { useMyListings } from '../hooks/useMyListings'
import { useDeleteListing } from '../hooks/useDeleteListing'
import { useAuth } from '../../auth/context/AuthContext'
import { Link } from 'react-router-dom'
import { Spinner } from '../../../shared/components/Spinner'
import numeral from 'numeral'
import clsx from 'clsx'
import './HostDashboard.css'

export function HostDashboard() {
  const { user } = useAuth()
  const { data, isLoading, isError } = useMyListings()
  const deleteListing = useDeleteListing()

  const listings = data?.data ?? []

  if (isLoading) return <Spinner />
  if (isError) return <div className="host-error">Failed to load your listings.</div>

  return (
    <div className="host-dashboard">
      <div className="host-dashboard__header">
        <div>
          <h1 className="host-dashboard__title">Host Dashboard</h1>
          <p className="host-dashboard__subtitle">Welcome, {user?.name}</p>
        </div>
        <Link to="/host/create" className="host-dashboard__create-btn">
          + New Listing
        </Link>
      </div>

      {/* Stats */}
      <div className="host-stats">
        <div className="host-stat">
          <p className="host-stat__value">{listings.length}</p>
          <p className="host-stat__label">Your listings</p>
        </div>
        <div className="host-stat">
          <p className="host-stat__value">
            {listings.filter((l) => l.available).length}
          </p>
          <p className="host-stat__label">Available</p>
        </div>
        <div className="host-stat">
          <p className="host-stat__value">
            {listings.filter((l) => !l.available).length}
          </p>
          <p className="host-stat__label">Booked</p>
        </div>
        <div className="host-stat">
          <p className="host-stat__value">
            {numeral(
              listings.reduce((sum, l) => sum + (l.pricePerNight ?? l.price ?? 0), 0)
            ).format('$0,0')}
          </p>
          <p className="host-stat__label">Total value</p>
        </div>
      </div>

      {/* Listings table */}
      {listings.length === 0 ? (
        <div className="host-empty">
          <p>You haven't created any listings yet.</p>
          <Link to="/host/create" className="host-empty__link">
            Create your first listing →
          </Link>
        </div>
      ) : (
        <div className="host-listings">
          <h2 className="host-listings__title">Your listings</h2>
          <div className="host-table">
            <div className="host-table__head">
              <span>Listing</span>
              <span>Price</span>
              <span>Status</span>
              <span>Actions</span>
            </div>
            {listings.map((listing) => (
              <div key={listing.id} className="host-table__row">
                <div className="host-table__listing">
                  <img
                    src={listing.imageUrl ?? listing.img}
                    alt={listing.title}
                    className="host-table__img"
                  />
                  <div>
                    <p className="host-table__name">{listing.title}</p>
                    <p className="host-table__location">{listing.location}</p>
                  </div>
                </div>
                <span className="host-table__price">
                  {numeral(listing.pricePerNight ?? listing.price).format('$0,0')}
                  <small>/night</small>
                </span>
                <span className={clsx('host-table__status', {
                  'host-table__status--available': listing.available,
                  'host-table__status--booked': !listing.available,
                })}>
                  {listing.available ? 'Available' : 'Booked'}
                </span>
                <div className="host-table__actions">
                  <Link
                    to={`/host/edit/${listing.id}`}
                    className="host-table__edit"
                  >
                    Edit
                  </Link>
                  <button
                    className="host-table__delete"
                    onClick={() => {
                      if (confirm('Delete this listing?')) {
                        deleteListing.mutate(listing.id)
                      }
                    }}
                    disabled={deleteListing.isPending}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}