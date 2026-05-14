import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { api } from '../../../lib/api'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import type { User } from '../../../types'
import './ProfilePage.css'

export function ProfilePage() {
  const { user, updateUser } = useAuth()
  const [form, setForm] = useState({
    name: user?.name ?? '',
    phone: user?.phone ?? '',
    bio: user?.bio ?? '',
  })
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [tab, setTab] = useState<'profile' | 'password'>('profile')

  // Set avatar preview from current user on mount
  useEffect(() => {
    if (user?.avatar) setAvatarPreview(user.avatar)
  }, [user?.avatar])

  const updateProfile = useMutation({
    mutationFn: async () => {
      // Step 1: update text fields
      const updated = await api.put<User>(`/api/v1/users/${user?.id}`, {
        name: form.name,
        phone: form.phone,
        bio: form.bio,
      })

      // Step 2: upload avatar if new file selected
      if (avatarFile) {
        const formData = new FormData()
        formData.append('image', avatarFile)
        try {
          const avatarRes = await api.upload<any>(`/api/v1/users/${user?.id}/avatar`, formData)
          // Backend returns { message, user } — get avatar from the user object
          const newAvatar = avatarRes?.user?.avatar ?? avatarRes?.avatar ?? updated.avatar
          return { ...updated, avatar: newAvatar }
        } catch (e) {
          console.error('Avatar upload failed:', e)
          toast.error('Profile saved but avatar upload failed')
        }
      }
      return updated
    },
    onSuccess: (updated) => {
      if (updated) {
        updateUser(updated as User)
        // Update preview to the saved avatar URL
        if (updated.avatar) setAvatarPreview(updated.avatar)
      }
      setAvatarFile(null)
      toast('Profile updated!')
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const changePassword = useMutation({
    mutationFn: () => api.post('/api/v1/auth/change-password', {
      currentPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword,
    }),
    onSuccess: () => {
      toast('Password changed!')
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { toast.error('Image must be under 5MB'); return }
    setAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(file))
  }

  return (
    <div className="profile-page">
      <h1 className="profile-title">My Profile</h1>

      <div className="profile-avatar-section">
        <div className="profile-avatar-wrap">
          {avatarPreview ? (
            <img
              src={avatarPreview}
              alt="Avatar"
              className="profile-avatar"
              onError={() => setAvatarPreview(null)}
            />
          ) : (
            <div className="profile-avatar-placeholder">
              {user?.name?.charAt(0)?.toUpperCase() ?? '?'}
            </div>
          )}
          <label className="profile-avatar-edit" title="Change photo">
            📷
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleAvatarChange} style={{ display: 'none' }} />
          </label>
        </div>
        <div>
          <h2 className="profile-name">{user?.name}</h2>
          <p className="profile-email">{user?.email}</p>
          <span className={`profile-role profile-role--${user?.role?.toLowerCase()}`}>{user?.role}</span>
        </div>
      </div>

      <div className="profile-tabs">
        <button className={`profile-tab ${tab === 'profile' ? 'profile-tab--active' : ''}`} onClick={() => setTab('profile')}>Profile Info</button>
        <button className={`profile-tab ${tab === 'password' ? 'profile-tab--active' : ''}`} onClick={() => setTab('password')}>Change Password</button>
      </div>

      {tab === 'profile' && (
        <div className="profile-form">
          <div className="profile-field">
            <label>Full name</label>
            <input className="profile-input" value={form.name} onChange={(e) => setForm(p => ({ ...p, name: e.target.value }))} />
          </div>
          <div className="profile-field">
            <label>Email (cannot be changed)</label>
            <input className="profile-input" type="email" value={user?.email ?? ''} disabled style={{ opacity: 0.5 }} />
          </div>
          <div className="profile-field">
            <label>Phone</label>
            <input className="profile-input" value={form.phone} onChange={(e) => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="+250788000000" />
          </div>
          <div className="profile-field">
            <label>Bio</label>
            <textarea className="profile-input profile-textarea" value={form.bio} onChange={(e) => setForm(p => ({ ...p, bio: e.target.value }))} placeholder="Tell people about yourself..." rows={3} />
          </div>
          {avatarFile && (
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>New photo selected: {avatarFile.name}</p>
          )}
          <button className="profile-save-btn" onClick={() => updateProfile.mutate()} disabled={updateProfile.isPending}>
            {updateProfile.isPending ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      )}

      {tab === 'password' && (
        <div className="profile-form">
          <div className="profile-field">
            <label>Current password</label>
            <input className="profile-input" type="password" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm(p => ({ ...p, currentPassword: e.target.value }))} />
          </div>
          <div className="profile-field">
            <label>New password</label>
            <input className="profile-input" type="password" value={passwordForm.newPassword} onChange={(e) => setPasswordForm(p => ({ ...p, newPassword: e.target.value }))} />
          </div>
          <div className="profile-field">
            <label>Confirm new password</label>
            <input className="profile-input" type="password" value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm(p => ({ ...p, confirmPassword: e.target.value }))} />
          </div>
          {passwordForm.newPassword && passwordForm.confirmPassword && passwordForm.newPassword !== passwordForm.confirmPassword && (
            <p className="profile-error">Passwords don't match</p>
          )}
          <button className="profile-save-btn" onClick={() => changePassword.mutate()} disabled={changePassword.isPending || (passwordForm.newPassword !== passwordForm.confirmPassword) || !passwordForm.newPassword}>
            {changePassword.isPending ? 'Changing...' : 'Change Password'}
          </button>
        </div>
      )}
    </div>
  )
}