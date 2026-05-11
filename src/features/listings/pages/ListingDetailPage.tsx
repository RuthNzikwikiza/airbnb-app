import { useParams, useNavigate } from 'react-router-dom'
import { useListing } from '../hooks/useListing'
import { useAuth } from '../../auth/context/AuthContext'
import { Spinner } from '../../../shared/components/Spinner'
import dayjs from 'dayjs'
import numeral from 'numeral'
import { FaHeart, FaRegHeart, FaStar, FaMapMarkerAlt, FaArrowLeft } from 'react-icons/fa'
import clsx from 'clsx'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import './ListingDetailPage.css'

export function ListingDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: listing, isLoading, isError } = useListing(id)
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: saved = [] } = useQuery<number[]>({
    queryKey: ['saved'],
    queryFn: () => JSON.parse(localStorage.getItem('zuri_saved') ?? '[]'),
    staleTime: Infinity,
  })

  const isSaved = listing ? saved.includes(listing.id) : false

  function handleToggleSave() {
    if (!listing) return
    const current = JSON.parse(localStorage.getItem('zuri_saved') ?? '[]') as number[]
    const updated = current.includes(listing.id)
      ? current.filter((x) => x !== listing.id)
      : [...current, listing.id]
    localStorage.setItem('zuri_saved', JSON.stringify(updated))
    queryClient.setQueryData(['saved'], updated)
    toast(isSaved ? `Removed: ${listing.title}` : `Saved: ${listing.title}`)
  }

  if (isLoading) return <Spinner />
  if (isError || !listing) return (
    <div className="detail-not-found">
      <p>Listing not found.</p>
      <button onClick={() => navigate('/listings')}>Back to listings</button>
    </div>
  )

  const formattedDate = dayjs(listing.availableFrom).format('MMMM D, YYYY')
  const formattedPrice = numeral(listing.price).format('$0,0')

  return (
    <div className="detail-page">
      <button className="detail-back" onClick={() => navigate(-1)}>
        <FaArrowLeft /> Back
      </button>

      <div className="detail-hero">
        <img src={listing.img} alt={listing.title} className="detail-hero__img" />
        <span className="detail-hero__category">{listing.category}</span>
        <button
          className={clsx('detail-hero__heart', { 'detail-hero__heart--saved': isSaved })}
          onClick={handleToggleSave}
        >
          {isSaved ? <FaHeart /> : <FaRegHeart />}
        </button>
        {listing.price > 300 && <span className="detail-hero__luxury">Luxury</span>}
      </div>

      <div className="detail-content">
        <div className="detail-main">
          <p className="detail-location"><FaMapMarkerAlt /> {listing.location}</p>
          <h1 className="detail-title">{listing.title}</h1>

          <div className="detail-meta">
            <div className="detail-rating">
              <FaStar className="detail-star" />
              <span>{listing.rating}</span>
            </div>
            {listing.superhost && <span className="detail-superhost">Superhost</span>}
            <span className={clsx('detail-status', {
              'detail-status--available': listing.available,
              'detail-status--booked': !listing.available,
            })}>
              {listing.available ? 'Available' : 'Booked'}
            </span>
          </div>

          <p className="detail-available">Available from {formattedDate}</p>

          <div className="detail-description">
            <h3>About this place</h3>
            <p>
              Experience the beauty of Rwanda from this stunning {listing.category} property
              located in {listing.location}. Whether visiting for business or leisure,
              you'll find everything you need for a memorable stay.
            </p>
          </div>

          <div className="detail-amenities">
            <h3>Amenities</h3>
            <div className="detail-amenities__grid">
              {['Free WiFi', 'Air conditioning', 'Kitchen', 'Parking',
                'Hot water', 'Security', 'TV', 'Balcony'].map((a) => (
                <span key={a} className="detail-amenity">{a}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="detail-booking">
          <div className="detail-booking__card">
            <p className="detail-booking__price">
              <span className="detail-booking__amount">{formattedPrice}</span>
              <span className="detail-booking__night"> / night</span>
            </p>
            {isAuthenticated && listing.available && (
              <button
                className="detail-booking__btn"
                onClick={() => navigate(`/listings/${listing.id}/book`)}
              >
                Reserve now
              </button>
            )}
            {!listing.available && (
              <button className="detail-booking__btn" disabled>Not available</button>
            )}
            <button
              className={clsx('detail-booking__save', { 'detail-booking__save--saved': isSaved })}
              onClick={handleToggleSave}
            >
              {isSaved ? <FaHeart /> : <FaRegHeart />}
              {isSaved ? ' Saved' : ' Save listing'}
            </button>
            <p className="detail-booking__note">You won't be charged yet</p>
          </div>
        </div>
      </div>
    </div>
  )
}