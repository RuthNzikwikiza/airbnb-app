import { memo } from 'react'
import { motion } from 'framer-motion'
import { FaHeart, FaRegHeart, FaStar, FaMapMarkerAlt, FaUsers } from 'react-icons/fa'
import numeral from 'numeral'
import clsx from 'clsx'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import type { Listing } from '../../../types'
import styles from './ListingCard.module.css'

const FALLBACKS = [
  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=400&h=260&fit=crop',
  'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=400&h=260&fit=crop',
  'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=400&h=260&fit=crop',
]

interface ListingCardProps {
  listing: Listing
}

export const ListingCard = memo(function ListingCard({ listing }: ListingCardProps) {
  const queryClient = useQueryClient()

  const { data: saved = [] } = useQuery<string[]>({
    queryKey: ['saved'],
    queryFn: () => JSON.parse(localStorage.getItem('zuri_saved') ?? '[]'),
    staleTime: Infinity,
  })

  const isSaved = saved.includes(listing.id)
  const img = listing.photos?.[0]?.url ?? FALLBACKS[listing.id.charCodeAt(0) % FALLBACKS.length]
  const isLuxury = listing.pricePerNight > 300
  const isSuperhost = listing.rating !== null && listing.rating !== undefined && listing.rating >= 4.7

  function handleToggle(e: React.MouseEvent) {
    e.stopPropagation()
    const current = JSON.parse(localStorage.getItem('zuri_saved') ?? '[]') as string[]
    const updated = current.includes(listing.id)
      ? current.filter((x) => x !== listing.id)
      : [...current, listing.id]
    localStorage.setItem('zuri_saved', JSON.stringify(updated))
    queryClient.setQueryData(['saved'], updated)
    toast(isSaved ? `Removed: ${listing.title}` : `Saved: ${listing.title}`)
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
        {isLuxury && <span className={styles.luxuryTag}>✨ Luxury</span>}
        {isSuperhost && !isLuxury && <span className={styles.superhostTag}>🏅 Superhost</span>}
      </div>
      <div className={styles.body}>
        <p className={styles.location}>
          <FaMapMarkerAlt className={styles.locationIcon} /> {listing.location}
        </p>
        <h3 className={styles.title}>{listing.title}</h3>
        <div className={styles.rating}>
          <FaStar className={styles.star} />
          <span className={styles.ratingValue}>
            {listing.rating ? numeral(listing.rating).format('0.0') : '—'}
          </span>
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