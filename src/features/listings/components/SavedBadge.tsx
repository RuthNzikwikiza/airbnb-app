import { FaHeart } from 'react-icons/fa'
import { useAuth } from '../../auth/context/AuthContext'
import { useQuery } from '@tanstack/react-query'
import { getSavedListingIds } from '../../../lib/savedListingsStorage'
import './SavedBadge.css'

export function SavedBadge() {
  const { user } = useAuth()

  const { data: savedIds = [] } = useQuery({
    queryKey: ['saved', user?.id],
    queryFn: () => getSavedListingIds(user?.id),
    staleTime: Infinity,
  })

  const count = savedIds.length

  return (
    <div className={`saved-badge ${count === 0 ? 'saved-badge--empty' : ''}`}>
      <FaHeart className="saved-badge__icon" />
      <span>{count === 1 ? '1 saved' : `${count} saved`}</span>
    </div>
  )
}