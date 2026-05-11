import { Link } from 'react-router-dom'
import { useLoginForm } from '../hooks/useLoginForm'
import './LoginPage.css'

export function LoginPage() {
  const { form, error, loading, handleChange, handleSubmit } = useLoginForm()

  return (
    <div className="login-page">
      <div className="login-page__left">
        <div className="login-page__brand">
          <h1>
            <span className="login-page__brand-zuri">Zuri</span>
            <span className="login-page__brand-stays"> Stays</span>
          </h1>
          <p className="login-page__tagline">Beautiful places to stay across Africa</p>
        </div>
      </div>

      <div className="login-page__right">
        <div className="login-page__form-wrap">
          <h2 className="login-page__title">Welcome back</h2>
          <p className="login-page__subtitle">Sign in to your account</p>
          <p className="login-page__hint">
          </p>

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="login-form__field">
              <label className="login-form__label">Email</label>
              <input
                className="login-form__input" type="email" name="email"
                placeholder="you@example.com" value={form.email}
                onChange={handleChange} required
              />
            </div>
            <div className="login-form__field">
              <label className="login-form__label">Password</label>
              <input
                className="login-form__input" type="password" name="password"
                placeholder="••••••••" value={form.password}
                onChange={handleChange} required
              />
            </div>
            {error && <p className="login-form__error">{error}</p>}
            <button className="login-form__btn" type="submit" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="login-page__register">
            Don't have an account?{' '}
            <Link to="/register" className="login-page__link">Register</Link>
          </p>
        </div>
      </div>
    </div>
  )
}