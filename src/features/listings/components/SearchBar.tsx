import { useRef, useEffect, useMemo } from 'react'
import { debounce } from 'lodash'
import { FaSearch } from 'react-icons/fa'
import { useStore } from '../../../store/StoreContext'
import './SearchBar.css'

export function SearchBar() {
  const { state, dispatch } = useStore()
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { inputRef.current?.focus() }, [])

  const debouncedDispatch = useMemo(
    () => debounce((value: string) => {
      dispatch({ type: 'SET_FILTER', payload: value })
    }, 300),
    [dispatch]
  )

  return (
    <div className="searchbar">
      <FaSearch className="searchbar__icon" />
      <input
        ref={inputRef}
        type="text"
        className="searchbar__input"
        placeholder="Search listings by title or location..."
        defaultValue={state.filter}
        onChange={(e) => debouncedDispatch(e.target.value)}
      />
    </div>
  )
}