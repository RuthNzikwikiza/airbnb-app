import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../features/auth/context/AuthContext'
import { FaSun, FaMoon } from 'react-icons/fa'
import { useState, useEffect } from 'react'
import './Navbar.css'

export function Navbar() {
  const { user, logout, isAdminUser, adminType } = useAuth()
  const navigate = useNavigate()

  const [dark, setDark] = useState(() => localStorage.getItem('zuri_theme') === 'dark')

  useEffect(() => {
    const theme = dark ? 'dark' : 'light'
    document.documentElement.setAttribute('data-theme', theme)
    document.body.setAttribute('data-theme', theme)
    localStorage.setItem('zuri_theme', theme)
  }, [dark])

  // Apply saved theme on mount
  useEffect(() => {
    const saved = localStorage.getItem('zuri_theme') ?? 'light'
    document.documentElement.setAttribute('data-theme', saved)
    document.body.setAttribute('data-theme', saved)
  }, [])

  function handleLogout() {
    logout()
    navigate('/login')
  }

  const role = user?.role?.toUpperCase()

  return (
    <nav className="navbar">
      <div className="navbar__left">
        <NavLink to={isAdminUser ? '/admin' : '/listings'} className="navbar__logo">
          <span className="navbar__logo-zuri">Zuri</span>
          <span className="navbar__logo-stays"> Stays</span>
        </NavLink>

        {!isAdminUser && (
          <>
            <NavLink to="/listings" end className={({ isActive }) =>
              isActive ? 'navbar__link navbar__link--active' : 'navbar__link'}>
              Listings
            </NavLink>
            <NavLink to="/dashboard" className={({ isActive }) =>
              isActive ? 'navbar__link navbar__link--active' : 'navbar__link'}>
              Dashboard
            </NavLink>
          </>
        )}

        {isAdminUser && (
          <NavLink to="/admin" className={({ isActive }) =>
            isActive ? 'navbar__link navbar__link--active' : 'navbar__link'}>
            {adminType === 'super' ? '🛡️ Super Admin' :
             adminType === 'booking' ? '📋 Booking Admin' :
             '🏠 Listing Admin'}
          </NavLink>
        )}
      </div>

      <div className="navbar__right">
        <button className="navbar__theme-toggle" onClick={() => setDark(d => !d)} title="Toggle theme">
          {dark ? <FaSun /> : <FaMoon />}
        </button>

        {user && (
          <NavLink to="/profile" className="navbar__user">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                className="navbar__avatar"
                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
              />
            ) : (
              <div className="navbar__avatar-circle">
                {user.name?.charAt(0)?.toUpperCase() ?? '?'}
              </div>
            )}
            <span className="navbar__name">{user.name}</span>
            <span className={`navbar__role navbar__role--${isAdminUser ? 'admin' : role?.toLowerCase()}`}>
              {isAdminUser ? adminType?.toUpperCase() : role}
            </span>
          </NavLink>
        )}

        <button className="navbar__logout" onClick={handleLogout}>Sign out</button>
      </div>
    </nav>
  )
}