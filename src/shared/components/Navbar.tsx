import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../features/auth/context/AuthContext'
import { useFavorites } from '../../features/listings/hooks/useFavorites'
import { FaHeart } from 'react-icons/fa'
import './Navbar.css'

export function Navbar() {
  const { user, logout } = useAuth()
  console.log('Current user role:', user?.role)
  const { count } = useFavorites()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <nav className="navbar">
      <div className="navbar__left">
        <NavLink to="/listings" className="navbar__logo">
          <span className="navbar__logo-zuri">Zuri</span>
          <span className="navbar__logo-stays"> Stays</span>
        </NavLink>
        <NavLink
          to="/listings"
          end
          className={({ isActive }) => isActive ? 'navbar__link navbar__link--active' : 'navbar__link'}
        >
          Listings
        </NavLink>
        <NavLink
          to="/dashboard"
          className={({ isActive }) => isActive ? 'navbar__link navbar__link--active' : 'navbar__link'}
        >
          Dashboard
        </NavLink>
      </div>
      <div className="navbar__right">
        {count > 0 && (
          <span className="navbar__saved"><FaHeart /> {count}</span>
        )}
        {user && (
          <div className="navbar__user">
            <img src={user.avatar} alt={user.name} className="navbar__avatar" />
            <span className="navbar__name">{user.name}</span>
          </div>
        )}
        <button className="navbar__logout" onClick={handleLogout}>Sign out</button>
      </div>
    </nav>
  )
}