import { useParams, useNavigate } from 'react-router-dom'
import { useListing } from '../hooks/useListing'
import { useAuth } from '../../auth/context/AuthContext'
import { Spinner } from '../../../shared/components/Spinner'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import { getSavedListingIds, toggleSavedListingId } from '../../../lib/savedListingsStorage'
import dayjs from 'dayjs'
import numeral from 'numeral'
import { FaHeart, FaRegHeart, FaStar, FaMapMarkerAlt, FaArrowLeft, FaUsers, FaWifi } from 'react-icons/fa'
import { useMutation } from '@tanstack/react-query'
import type { Review } from '../../../types'
import clsx from 'clsx'
import toast from 'react-hot-toast'
import { useState } from 'react'
import './ListingDetailPage.css'

const PLACEHOLDER_IMAGE = '/placeholder.svg'

export function ListingDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: listing, isLoading, isError } = useListing(id)
  const { user, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [reviewText, setReviewText] = useState('')
  const [reviewRating, setReviewRating] = useState(5)

  const { data: saved = [] } = useQuery<string[]>({
    queryKey: ['saved', user?.id],
    queryFn: () => getSavedListingIds(user?.id),
    staleTime: Infinity,
  })

  const { data: reviews = [] } = useQuery<Review[]>({
    queryKey: ['reviews', id],
    queryFn: async () => {
      const response = await api.get<Review[] | { data: Review[] }>(`/api/v1/listings/${id}/reviews`)
      return (response as any).data ?? response
    },
    enabled: !!id,
  })

  const { data: hostFromApi } = useQuery<any>({
    queryKey: ['user', listing?.hostId],
    queryFn: async () => {
      const response = await api.get<any>(`/api/v1/users/${listing?.hostId}`)
      return (response as any).data ?? response
    },
    enabled: !!listing?.hostId && !!id && !listing?.host,
    staleTime: 3 * 60 * 1000,
  })

  const host = listing?.host ?? hostFromApi
  const hostName = typeof host === 'object' ? host?.name : undefined
  const hostEmail = typeof host === 'object' ? host?.email ?? '' : ''

  const displayedRating = reviews.length > 0
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : listing?.rating ?? null

  const submitReview = useMutation({
    mutationFn: () => api.post(`/api/v1/listings/${id}/reviews`, { rating: reviewRating, comment: reviewText }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews', id] })
      queryClient.invalidateQueries({ queryKey: ['listing', id] })
      setReviewText('')
      setReviewRating(5)
      toast('Review submitted!')
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const deleteReview = useMutation({
    mutationFn: (reviewId: string) => api.delete(`/api/v1/reviews/${reviewId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews', id] })
      toast('Review deleted')
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const isSaved = listing ? saved.includes(listing.id) : false

  function handleToggleSave() {
    if (!listing) return
    const isSavedNow = saved.includes(listing.id)
    toggleSavedListingId(listing.id, user?.id)
    const updated = getSavedListingIds(user?.id)
    queryClient.setQueryData(['saved', user?.id], updated)
    toast(isSavedNow ? `Removed: ${listing.title}` : `Saved: ${listing.title}`)
  }

  if (isLoading && !listing) return <Spinner />

  if (isError || !listing) return (
    <div className="detail-not-found">
      <p>Listing not found.</p>
      <button onClick={() => navigate('/listings')}>Back to listings</button>
    </div>
  )

  const img = listing.photos?.[0]?.url ?? PLACEHOLDER_IMAGE
  const allPhotos = listing.photos ?? []
  const isLuxury = listing.pricePerNight > 300

  return (
    <div className="detail-page">
      <button className="detail-back" onClick={() => navigate(-1)}>
        <FaArrowLeft /> Back
      </button>

      {/* Photo gallery */}
      <div className="detail-gallery">
        <img src={img} alt={listing.title} className="detail-gallery__main" />
        {allPhotos.length > 1 && (
          <div className="detail-gallery__grid">
            {allPhotos.slice(1, 5).map((p: any) => (
              <img key={p.id} src={p.url} alt={listing.title} className="detail-gallery__thumb" />
            ))}
          </div>
        )}
      </div>

      <div className="detail-content">
        <div className="detail-main">
          <p className="detail-location"><FaMapMarkerAlt /> {listing.location}</p>
          <h1 className="detail-title">{listing.title}</h1>

          <div className="detail-meta">
            <div className="detail-rating">
              <FaStar className="detail-star" />
              <span>{displayedRating ? numeral(displayedRating).format('0.0') : 'New'}</span>
              <span className="detail-reviews-count">({reviews.length} reviews)</span>
            </div>
            <span className="detail-guests"><FaUsers /> {listing.guests} guests</span>
            <span className="detail-type">{listing.type}</span>
            {isLuxury && <span className="detail-superhost"> Luxury</span>}
          </div>

          {hostName && (
            <div className="detail-host">
              <div className="detail-host__avatar">
                {typeof host === 'object' && host.avatar ? (
                  <img src={host.avatar} alt={hostName} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                ) : hostName?.charAt(0)?.toUpperCase()}
              </div>
              <div>
                <p className="detail-host__name">{hostName}</p>
                {hostEmail && <p className="detail-host__email">{hostEmail}</p>}
              </div>
            </div>
          )}

          {listing.description && (
            <div className="detail-description">
              <h3>About this place</h3>
              <p>{listing.description}</p>
            </div>
          )}

          {listing.amenities?.length > 0 && (
            <div className="detail-amenities">
              <h3>Amenities</h3>
              <div className="detail-amenities__grid">
                {listing.amenities.map((a: string) => (
                  <span key={a} className="detail-amenity"><FaWifi /> {a}</span>
                ))}
              </div>
            </div>
          )}

          {/* Reviews section */}
          <div className="detail-reviews">
            <h3>Reviews ({reviews.length})</h3>

            {isAuthenticated && user?.role === 'GUEST' && (
              <div className="review-form">
                <div className="review-form__stars">
                  {[1,2,3,4,5].map((s) => (
                    <button key={s} onClick={() => setReviewRating(s)} className={`review-form__star ${s <= reviewRating ? 'review-form__star--active' : ''}`}>★</button>
                  ))}
                </div>
                <textarea className="review-form__input" placeholder="Share your experience..." value={reviewText} onChange={(e) => setReviewText(e.target.value)} rows={3} />
                <button className="review-form__submit" onClick={() => submitReview.mutate()} disabled={!reviewText.trim() || submitReview.isPending}>
                  {submitReview.isPending ? 'Submitting...' : 'Submit Review'}
                </button>
              </div>
            )}

            {reviews.length === 0 ? (
              <p className="detail-reviews__empty">No reviews yet. Be the first!</p>
            ) : (
              <div className="detail-reviews__list">
                {reviews.map((review) => (
                  <div key={review.id} className="review-item">
                    <div className="review-item__header">
                      <div className="review-item__avatar">{review.user?.name?.charAt(0) ?? '?'}</div>
                      <div>
                        <p className="review-item__name">{review.user?.name ?? 'Guest'}</p>
                        <p className="review-item__date">{dayjs(review.createdAt).format('MMM YYYY')}</p>
                      </div>
                      <div className="review-item__stars">{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</div>
                      {user?.id === review.userId && (
                        <button className="review-item__delete" onClick={() => deleteReview.mutate(review.id)}>Delete</button>
                      )}
                    </div>
                    <p className="review-item__comment">{review.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Booking card */}
        <div className="detail-booking">
          <div className="detail-booking__card">
            <p className="detail-booking__price">
              <span className="detail-booking__amount">{numeral(listing.pricePerNight).format('$0,0')}</span>
              <span className="detail-booking__night"> / night</span>
            </p>
            {isAuthenticated && user?.role === 'GUEST' && (
              <button className="detail-booking__btn" onClick={() => navigate(`/listings/${listing.id}/book`)}>
                Reserve now
              </button>
            )}
            {!isAuthenticated && (
              <button className="detail-booking__btn" onClick={() => navigate('/login')}>Login to reserve</button>
            )}
            <button className={clsx('detail-booking__save', { 'detail-booking__save--saved': isSaved })} onClick={handleToggleSave}>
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