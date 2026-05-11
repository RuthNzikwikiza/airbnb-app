import { FaHeart } from 'react-icons/fa'
import { useFavorites } from '../hooks/useFavorites'
import './SavedBadge.css'

export function SavedBadge() {
  const { count } = useFavorites()
  return (
    <div className={`saved-badge ${count === 0 ? 'saved-badge--empty' : ''}`}>
      <FaHeart className="saved-badge__icon" />
      <span>{count === 1 ? '1 saved' : `${count} saved`}</span>
    </div>
  )
}