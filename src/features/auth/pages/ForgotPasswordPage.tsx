import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../../lib/api'
import toast from 'react-hot-toast'
import './LoginPage.css'
import './ForgotPasswordPage.css'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      await api.post('/api/v1/auth/forgot-password', { email })
      setSent(true)
      toast('Reset link sent! Check your email.')
    } catch (err) {
      // Show success even on error to prevent email enumeration
      setSent(true)
      toast('If that email exists, a reset link has been sent.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-page__left">
        <div className="login-page__brand">
          <h1>
            <span className="login-page__brand-zuri">Zuri</span>
            <span className="login-page__brand-stays"> Stays</span>
          </h1>
          <p className="login-page__tagline">Reset your password</p>
        </div>
      </div>

      <div className="login-page__right">
        <div className="login-page__form-wrap">
          <h2 className="login-page__title">Forgot password?</h2>
          <p className="login-page__subtitle">Enter your email and we'll send a reset link</p>

          {sent ? (
            <div className="forgot-success">
              <p>✅ Check your email for the reset link.</p>
              <p>If you don't see it, check your spam folder.</p>
              <Link to="/login" className="login-form__btn" style={{ display: 'block', textAlign: 'center', marginTop: 16 }}>
                Back to login
              </Link>
            </div>
          ) : (
            <form className="login-form" onSubmit={handleSubmit}>
              <div className="login-form__field">
                <label className="login-form__label">Email address</label>
                <input
                  className="login-form__input"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required autoFocus
                />
              </div>
              <button className="login-form__btn" type="submit" disabled={loading}>
                {loading ? 'Sending...' : 'Send reset link'}
              </button>
            </form>
          )}

          <div className="login-page__links">
            <Link to="/login" className="login-page__link">← Back to login</Link>
          </div>
        </div>
      </div>
    </div>
  )
}