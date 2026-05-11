import { createContext, useContext, useState } from 'react'
import { api } from '../../../lib/api'
import type { User } from '../../../types'

interface AuthContextType {
  user: User | null
  token: string | null
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, username: string, phone: string, password: string, role: string) => Promise<void>
  logout: () => void
  isAuthenticated: boolean
  updateUser: (user: User) => void
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem('zuri_user')
      return stored ? JSON.parse(stored) : null
    } catch { return null }
  })

  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem('zuri_token')
  )

  async function login(email: string, password: string): Promise<void> {
    const res = await api.post<{ token: string; user: User }>(
      '/api/v1/auth/login',
      { email, password }
    )
    const cleanUser: User = {
      id: res.user.id,
      name: res.user.name,
      email: res.user.email,
      username: res.user.username,
      phone: res.user.phone,
      role: res.user.role,
      avatar: res.user.avatar,
      bio: res.user.bio,
    }
    setUser(cleanUser)
    setToken(res.token)
    localStorage.setItem('zuri_token', res.token)
    localStorage.setItem('zuri_user', JSON.stringify(cleanUser))
  }

  async function register(
    name: string, email: string, username: string,
    phone: string, password: string, role: string
  ): Promise<void> {
    await api.post('/api/v1/auth/register', { name, email, username, phone, password, role })
    await login(email, password)
  }

  function logout(): void {
    setUser(null)
    setToken(null)
    localStorage.removeItem('zuri_token')
    localStorage.removeItem('zuri_user')
    localStorage.removeItem('zuri_saved')
  }

  function updateUser(updated: User): void {
    setUser(updated)
    localStorage.setItem('zuri_user', JSON.stringify(updated))
  }

  return (
    <AuthContext.Provider value={{
      user, token, login, register, logout, updateUser,
      isAuthenticated: user !== null,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}