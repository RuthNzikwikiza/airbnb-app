import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './LoginPage.css'
import './RegisterPage.css'

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    name: '', email: '', username: '', phone: '', password: '', role: 'GUEST'
  })

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
    setError('')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      await register(form.name, form.email, form.username, form.phone, form.password, form.role)
      navigate('/listings')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed')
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
          <p className="login-page__tagline">Join thousands discovering Rwanda's finest stays</p>
        </div>
      </div>

      <div className="login-page__right">
        <div className="login-page__form-wrap">
          <h2 className="login-page__title">Create account</h2>
          <p className="login-page__subtitle">Start exploring Zuri Stays</p>

          <form className="login-form register-form" onSubmit={handleSubmit}>
            <div className="login-form__field">
              <label className="login-form__label">Full name</label>
              <input className="login-form__input" type="text" name="name" placeholder="Your full name" value={form.name} onChange={handleChange} required />
            </div>
            <div className="login-form__field">
              <label className="login-form__label">Username</label>
              <input className="login-form__input" type="text" name="username" placeholder="username" value={form.username} onChange={handleChange} required />
            </div>
            <div className="login-form__field">
              <label className="login-form__label">Email</label>
              <input className="login-form__input" type="email" name="email" placeholder="you@example.com" value={form.email} onChange={handleChange} required />
            </div>
            <div className="login-form__field">
              <label className="login-form__label">Phone</label>
              <input className="login-form__input" type="text" name="phone" placeholder="+250788000000" value={form.phone} onChange={handleChange} required />
            </div>
            <div className="login-form__field">
              <label className="login-form__label">Password</label>
              <input className="login-form__input" type="password" name="password" placeholder="Min 8 characters" value={form.password} onChange={handleChange} required />
            </div>
            <div className="login-form__field">
              <label className="login-form__label">I am a</label>
              <select className="login-form__input" name="role" value={form.role} onChange={handleChange}>
                <option value="GUEST">Guest — I want to book stays</option>
                <option value="HOST">Host — I want to list my property</option>
              </select>
            </div>
            {error && <p className="login-form__error">{error}</p>}
            <button className="login-form__btn" type="submit" disabled={loading}>
              {loading ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <p className="login-page__register">
            Already have an account?{' '}
            <Link to="/login" className="login-page__link">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}