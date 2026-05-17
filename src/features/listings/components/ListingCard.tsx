import { memo } from 'react'
import { motion } from 'framer-motion'
import { FaHeart, FaRegHeart, FaStar, FaMapMarkerAlt, FaUsers } from 'react-icons/fa'
import numeral from 'numeral'
import clsx from 'clsx'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { api } from '../../../lib/api'
import { useAuth } from '../../auth/context/AuthContext'
import { getSavedListingIds, toggleSavedListingId } from '../../../lib/savedListingsStorage'
import type { Listing, Review } from '../../../types'
import styles from './ListingCard.module.css'

const PLACEHOLDER_IMAGE = '/placeholder.svg'

interface ListingCardProps {
  listing: Listing
}

export const ListingCard = memo(function ListingCard({ listing }: ListingCardProps) {
  const queryClient = useQueryClient()
  const { user } = useAuth()

  const { data: saved = [] } = useQuery<string[]>({
    queryKey: ['saved', user?.id],
    queryFn: () => getSavedListingIds(user?.id),
    staleTime: Infinity,
  })

  const { data: reviews = [] } = useQuery<Review[]>({
    queryKey: ['reviews', listing.id],
    queryFn: async () => {
      const response = await api.get<Review[] | { data: Review[] }>(`/api/v1/listings/${listing.id}/reviews`)
      return (response as any).data ?? response
    },
  })

  const isSaved = saved.includes(listing.id)
  const hostName = listing.host?.name
  const img = listing.photos?.[0]?.url ?? PLACEHOLDER_IMAGE
  const isLuxury = listing.pricePerNight > 300
  
  const displayedRating = reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : listing.rating
  const isSuperhost = displayedRating !== null && displayedRating !== undefined && displayedRating >= 4.7

  function handleToggle(e: React.MouseEvent) {
    e.stopPropagation()
    const isSavedNow = saved.includes(listing.id)
    toggleSavedListingId(listing.id, user?.id)
    const updated = getSavedListingIds(user?.id)
    queryClient.setQueryData(['saved', user?.id], updated)
    toast(isSavedNow ? `Removed: ${listing.title}` : `Saved: ${listing.title}`)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={clsx(styles.card, {
        [styles.cardSaved]: isSaved,
        [styles.cardLuxury]: isLuxury,
      })}
    >
      <div className={styles.imageWrap}>
        <img src={img} alt={listing.title} className={styles.image} />
        <span className={styles.category}>{listing.type}</span>
        <button
          className={clsx(styles.heart, { [styles.heartSaved]: isSaved })}
          onClick={handleToggle}
        >
          {isSaved ? <FaHeart /> : <FaRegHeart />}
        </button>
        {isLuxury && <span className={styles.luxuryTag}>Luxury</span>}
        {isSuperhost && !isLuxury && <span className={styles.superhostTag}>Superhost</span>}
      </div>
      <div className={styles.body}>
        <p className={styles.location}>
          <FaMapMarkerAlt className={styles.locationIcon} /> {listing.location}
        </p>
        <h3 className={styles.title}>{listing.title}</h3>
        {hostName && (
          <p className={styles.hostName}>Hosted by {hostName}</p>
        )}
        <div className={styles.rating}>
          <FaStar className={styles.star} />
          <span className={styles.ratingValue}>
            {displayedRating ? numeral(displayedRating).format('0.0') : '—'}
          </span>
          {reviews.length > 0 && <span className={styles.reviewCount}>({reviews.length})</span>}
          <span className={styles.guests}><FaUsers /> {listing.guests}</span>
        </div>
        <div className={styles.footer}>
          <div>
            <span className={styles.priceValue}>{numeral(listing.pricePerNight).format('$0,0')}</span>
            <span className={styles.priceNight}> / night</span>
          </div>
        </div>
      </div>
    </motion.div>
  )
})