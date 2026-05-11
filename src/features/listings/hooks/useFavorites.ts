import toast from 'react-hot-toast'
import { useStore } from '../../../store/StoreContext'

interface UseFavoritesReturn {
  saved: number[]
  toggle: (id: number, title: string) => void
  count: number
  isSaved: (id: number) => boolean
}

export function useFavorites(): UseFavoritesReturn {
  const { state, dispatch } = useStore()

  function toggle(id: number, title: string): void {
    const alreadySaved = state.saved.includes(id)
    dispatch({ type: 'TOGGLE_FAVORITE', payload: id })
    if (alreadySaved) {
      toast(`Removed: ${title}`)
    } else {
      toast(`Saved: ${title}`)
    }
  }

  return {
    saved: state.saved,
    toggle,
    count: state.saved.length,
    isSaved: (id: number) => state.saved.includes(id),
  }
}