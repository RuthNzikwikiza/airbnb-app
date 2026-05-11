import { memo } from 'react'
import { motion } from 'framer-motion'
import { FaHeart, FaRegHeart, FaStar, FaMapMarkerAlt } from 'react-icons/fa'
import { format } from 'date-fns'
import numeral from 'numeral'
import clsx from 'clsx'
import { useFavorites } from '../hooks/useFavorites'
import type { Listing } from '../../../types'
import styles from './ListingCard.module.css'

interface ListingCardProps {
  listing: Listing
}

export const ListingCard = memo(function ListingCard({ listing }: ListingCardProps) {
  const { isSaved, toggle } = useFavorites()
  const saved = isSaved(listing.id)
 const { title, location, rating, superhost, available, category } = listing
const price = listing.pricePerNight ?? listing.price
const img = listing.imageUrl ?? listing.img
const dateValue = listing.availableFrom ?? listing.createdAt
const formattedDate = dateValue ? format(new Date(dateValue), 'MMM d, yyyy') : 'Available soon'
const formattedPrice = numeral(price).format('$0,0')
  const formattedRating = numeral(rating).format('0.00')

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className={clsx(styles.card, {
        [styles.cardSaved]: saved,
        [styles.cardLuxury]: price > 300,
        [styles.cardSuperhost]: superhost,
        [styles.cardBooked]: !available,
      })}
    >
      <div className={styles.imageWrap}>
        <img src={img} alt={title} className={styles.image} />
        <span className={styles.category}>{category}</span>
        <button
          className={clsx(styles.heart, { [styles.heartSaved]: saved })}
          onClick={(e) => { e.stopPropagation(); toggle(listing.id, title) }}
          aria-label={saved ? 'Remove from saved' : 'Save listing'}
        >
          {saved ? <FaHeart /> : <FaRegHeart />}
        </button>
        {price > 300 && <span className={styles.luxuryTag}>Luxury</span>}
      </div>
      <div className={styles.body}>
        <p className={styles.location}>
          <FaMapMarkerAlt className={styles.locationIcon} /> {location}
        </p>
        <h3 className={styles.title}>{title}</h3>
        <div className={styles.rating}>
          <FaStar className={styles.star} />
          <span className={styles.ratingValue}>{formattedRating}</span>
          {superhost && <span className={styles.superhost}>Superhost</span>}
        </div>
        <div className={styles.footer}>
          <div>
            <span className={styles.priceValue}>{formattedPrice}</span>
            <span className={styles.priceNight}> / night</span>
          </div>
          <span className={clsx(styles.status, {
            [styles.statusAvailable]: available,
            [styles.statusBooked]: !available,
          })}>
            {available ? 'Available' : 'Booked'}
          </span>
        </div>
        <p className={styles.date}>Available from {formattedDate}</p>
      </div>
    </motion.div>
  )
})