import { useState, useRef } from 'react'
import { FaSearch, FaFilter, FaTimes, FaChevronDown } from 'react-icons/fa'
import './SearchBar.css'

interface SearchParams {
  search: string
  type: string
  minPrice: number | undefined
  maxPrice: number | undefined
  guests: number | undefined
}

interface SearchBarProps {
  onSearch: (params: SearchParams) => void
}

export function SearchBar({ onSearch }: SearchBarProps) {
  const [search, setSearch] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [type, setType] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [guests, setGuests] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  function buildParams(s = search): SearchParams {
    return {
      search: s,
      type,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      guests: guests ? Number(guests) : undefined,
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') {
      onSearch(buildParams())
      setShowFilters(false)
    }
  }

  function applyFilters() {
    onSearch(buildParams())
    setShowFilters(false)
  }

  function clearAll() {
    setSearch('')
    setType('')
    setMinPrice('')
    setMaxPrice('')
    setGuests('')
    onSearch({ search: '', type: '', minPrice: undefined, maxPrice: undefined, guests: undefined })
    inputRef.current?.focus()
  }

  const hasFilters = type || minPrice || maxPrice || guests
  const hasAny = search || hasFilters

  return (
    <div className="searchbar-wrap">
      <div className="searchbar">
        <FaSearch className="searchbar__icon" />
        <input
          ref={inputRef}
          type="text"
          className="searchbar__input"
          placeholder="Search listings by name or location"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button
          className={`searchbar__filter-btn ${hasFilters ? 'searchbar__filter-btn--active' : ''}`}
          onClick={() => setShowFilters(!showFilters)}
          type="button"
        >
          <FaFilter />
          {hasFilters && <span className="searchbar__filter-dot" />}
          <FaChevronDown style={{ fontSize: 10, marginLeft: 2 }} />
        </button>
        <button
          className="searchbar__search-btn"
          onClick={() => onSearch(buildParams())}
          type="button"
        >
          Search
        </button>
        {hasAny && (
          <button className="searchbar__clear" onClick={clearAll} type="button">
            <FaTimes />
          </button>
        )}
      </div>

      {showFilters && (
        <div className="searchbar__filters">
          <div className="searchbar__filter-row">
            <div className="searchbar__filter-field">
              <label>Property type</label>
              <select value={type} onChange={(e) => setType(e.target.value)} className="searchbar__select">
                <option value="">All types</option>
                <option value="apartment">Apartment</option>
                <option value="house">House</option>
                <option value="villa">Villa</option>
                <option value="cabin">Cabin</option>
                <option value="studio">Studio</option>
                <option value="loft">Loft</option>
              </select>
            </div>
            <div className="searchbar__filter-field">
              <label>Min price ($)</label>
              <input type="number" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder="0" className="searchbar__filter-input" min={0} />
            </div>
            <div className="searchbar__filter-field">
              <label>Max price ($)</label>
              <input type="number" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="Any" className="searchbar__filter-input" min={0} />
            </div>
            <div className="searchbar__filter-field">
              <label>Guests</label>
              <input type="number" value={guests} onChange={(e) => setGuests(e.target.value)} placeholder="Any" className="searchbar__filter-input" min={1} />
            </div>
          </div>
          <div className="searchbar__filter-actions">
            <button className="searchbar__filter-clear" onClick={clearAll} type="button">Clear all</button>
            <button className="searchbar__filter-apply" onClick={applyFilters} type="button">Apply filters</button>
          </div>
        </div>
      )}
    </div>
  )
}