import { Link } from 'react-router-dom'
import './NotFoundPage.css'

export function NotFoundPage() {
  return (
    <div className="not-found">
      <h1 className="not-found__code">404</h1>
      <h2 className="not-found__title">Page not found</h2>
      <p className="not-found__text">The page you're looking for doesn't exist.</p>
      <Link to="/listings" className="not-found__btn">Back to listings</Link>
    </div>
  )
}