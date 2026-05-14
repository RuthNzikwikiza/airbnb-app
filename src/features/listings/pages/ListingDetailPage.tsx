import { useParams, useNavigate } from 'react-router-dom'
import { useListing } from '../hooks/useListing'
import { useAuth } from '../../auth/context/AuthContext'
import { Spinner } from '../../../shared/components/Spinner'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import dayjs from 'dayjs'
import numeral from 'numeral'
import { FaHeart, FaRegHeart, FaStar, FaMapMarkerAlt, FaArrowLeft, FaUsers, FaWifi } from 'react-icons/fa'
import { useMutation } from '@tanstack/react-query'
import type { Review } from '../../../types'
import clsx from 'clsx'
import toast from 'react-hot-toast'
import { useState } from 'react'
import './ListingDetailPage.css'

const FALLBACKS: Record<string, string> = {
  apartment: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&h=500&fit=crop',
  house: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=800&h=500&fit=crop',
  villa: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800&h=500&fit=crop',
  cabin: 'https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?w=800&h=500&fit=crop',
}

export function ListingDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: listing, isLoading, isError } = useListing(id)
  const { user, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [reviewText, setReviewText] = useState('')
  const [reviewRating, setReviewRating] = useState(5)

  const { data: saved = [] } = useQuery<string[]>({
    queryKey: ['saved'],
    queryFn: () => JSON.parse(localStorage.getItem('zuri_saved') ?? '[]'),
    staleTime: Infinity,
  })

  const { data: reviews = [] } = useQuery<Review[]>({
    queryKey: ['reviews', id],
    queryFn: () => api.get<Review[]>(`/api/v1/listings/${id}/reviews`),
    enabled: !!id,
  })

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
    const current = JSON.parse(localStorage.getItem('zuri_saved') ?? '[]') as string[]
    const updated = current.includes(listing.id)
      ? current.filter((x) => x !== listing.id)
      : [...current, listing.id]
    localStorage.setItem('zuri_saved', JSON.stringify(updated))
    queryClient.setQueryData(['saved'], updated)
    toast(isSaved ? `Removed: ${listing.title}` : `Saved: ${listing.title}`)
  }

  if (isLoading && !listing) return <Spinner />

  if (isError || !listing) return (
    <div className="detail-not-found">
      <p>Listing not found.</p>
      <button onClick={() => navigate('/listings')}>Back to listings</button>
    </div>
  )

  const img = listing.photos?.[0]?.url ?? FALLBACKS[listing.type?.toLowerCase()] ?? 'https://images.unsplash.com/photo-1493246507139-91e8fad9978e?w=800&h=500&fit=crop'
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
            {allPhotos.slice(1, 5).map((p) => (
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
              <span>{listing.rating ? numeral(listing.rating).format('0.0') : 'New'}</span>
              <span className="detail-reviews-count">({reviews.length} reviews)</span>
            </div>
            <span className="detail-guests"><FaUsers /> {listing.guests} guests</span>
            <span className="detail-type">{listing.type}</span>
            {isLuxury && <span className="detail-superhost"> Luxury</span>}
          </div>

          {listing.host && (
            <div className="detail-host">
              <div className="detail-host__avatar">
                {listing.host.avatar ? (
                  <img src={listing.host.avatar} alt={listing.host.name} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                ) : listing.host.name?.charAt(0)?.toUpperCase()}
              </div>
              <div>
                <p className="detail-host__label">Hosted by</p>
                <p className="detail-host__name">{listing.host.name}</p>
                <p className="detail-host__email">{listing.host.email}</p>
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
                {listing.amenities.map((a) => (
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