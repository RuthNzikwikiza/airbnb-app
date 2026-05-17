import { createContext, useContext, useState } from 'react'
import { api } from '../../../lib/api'
import { getAdminType, isAdmin } from '../../../lib/adminConfig'
import type { User } from '../../../types'
import type { AdminType } from '../../../lib/adminConfig'

interface AuthContextType {
  user: User | null
  token: string | null
  adminType: AdminType
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, username: string, phone: string, password: string, role: string) => Promise<void>
  logout: () => void
  updateUser: (user: User) => void
  isAuthenticated: boolean
  isAdminUser: boolean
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

  const adminType = user ? getAdminType(user.email) : null

  async function login(email: string, password: string): Promise<void> {
    const res = await api.post<{ token: string; user: User }>(
      '/api/v1/auth/login',
      { email, password }
    )

    localStorage.setItem('zuri_token', res.token)
    setToken(res.token)

    const cleanUser: User = {
      id: res.user.id,
      name: res.user.name,
      email: res.user.email,
      username: res.user.username,
      phone: (res.user as any).phone ?? '',
      role: res.user.role,
      avatar: (res.user as any).avatar ?? null,
      bio: (res.user as any).bio ?? null,
    }

    setUser(cleanUser)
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
    const currentUser = user
    setUser(null)
    setToken(null)
    localStorage.removeItem('zuri_token')
    localStorage.removeItem('zuri_user')
    // Clear user-specific saved listings
    if (currentUser?.id) {
      localStorage.removeItem(`zuri_saved_${currentUser.id}`)
    }
    localStorage.removeItem('zuri_saved_guest')
  }

  function updateUser(updated: User): void {
    // Always merge with existing to preserve all fields including avatar
    const merged = { ...user, ...updated }
    setUser(merged as User)
    localStorage.setItem('zuri_user', JSON.stringify(merged))
  }

  return (
    <AuthContext.Provider value={{
      user, token, adminType,
      login, register, logout, updateUser,
      isAuthenticated: user !== null,
      isAdminUser: user ? isAdmin(user.email) : false,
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