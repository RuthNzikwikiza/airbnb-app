import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import { useAuth } from '../../auth/context/AuthContext'
import { Spinner } from '../../../shared/components/Spinner'
import numeral from 'numeral'
import dayjs from 'dayjs'
import clsx from 'clsx'
import toast from 'react-hot-toast'
import './AdminDashboard.css'

export function AdminDashboard() {
  const { adminType, user } = useAuth()
  const queryClient = useQueryClient()

  const { data: usersRaw, isLoading: ul } = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: () => api.get<any>('/api/v1/users'),
  })

  const { data: listingsRaw, isLoading: ll } = useQuery({
    queryKey: ['admin', 'listings'],
    queryFn: () => api.get<any>('/api/v1/listings?limit=100'),
    enabled: adminType === 'super' || adminType === 'listing',
  })

  const { data: bookingsRaw, isLoading: bl } = useQuery({
    queryKey: ['admin', 'bookings'],
    queryFn: () => api.get<any>('/api/v1/bookings'),
    enabled: adminType === 'super' || adminType === 'booking',
  })

  const deleteUser = useMutation({
    mutationFn: (id: string) => api.delete(`/api/v1/users/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'bookings'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'listings'] })
      toast('User removed')
    },
    onError: (e: Error) => toast.error(`Failed to remove user: ${e.message}`),
  })

  const deleteListing = useMutation({
    mutationFn: (id: string) => api.delete(`/api/v1/listings/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'listings'] })
      queryClient.invalidateQueries({ queryKey: ['listings'] })
      toast('Listing removed')
    },
    onError: (e: Error) => toast.error(`Failed: ${e.message}`),
  })

  const cancelBooking = useMutation({
    mutationFn: (id: string) => api.delete(`/api/v1/bookings/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'bookings'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] })
      toast('Booking cancelled')
    },
    onError: (e: Error) => toast.error(`Failed: ${e.message}`),
  })

  if (ul || ll || bl) return <Spinner />

  const allUsers: any[] = usersRaw?.data ?? (Array.isArray(usersRaw) ? usersRaw : [])
  const allListings: any[] = listingsRaw?.data ?? []
  const allBookings: any[] = bookingsRaw?.data ?? (Array.isArray(bookingsRaw) ? bookingsRaw : [])
  const usersById = new Map(allUsers.map((u: any) => [u.id, u]))

  // Identify admins by email from adminConfig
  const ADMIN_EMAILS = ['rukundo@gmail.com', 'songa@gmail.com', 'iradukunda@gmail.com']
  const admins = allUsers.filter((u: any) => ADMIN_EMAILS.includes(u.email?.toLowerCase()))
  const hosts = allUsers.filter((u: any) => u.role === 'HOST' && !ADMIN_EMAILS.includes(u.email?.toLowerCase()))
  const guests = allUsers.filter((u: any) => u.role === 'GUEST' && !ADMIN_EMAILS.includes(u.email?.toLowerCase()))
  const totalRevenue = allBookings.reduce((s: number, b: any) => s + (b.totalPrice ?? 0), 0)

  return (
    <div className="admin-dashboard">
      <div className="admin-header">
        <h1 className="admin-title">
          {adminType === 'super' ? ' Super Admin' :
           adminType === 'booking' ? ' Booking Admin' :
           ' Listing Admin'}
        </h1>
        <p className="admin-subtitle">Logged in as {user?.name} · {user?.email}</p>
      </div>

      {/* ══ SUPER ADMIN ══ */}
      {adminType === 'super' && (
        <>
          <div className="admin-stats">
            <div className="admin-stat"><p className="admin-stat__value">{admins.length}</p><p className="admin-stat__label">Admins</p></div>
            <div className="admin-stat"><p className="admin-stat__value">{hosts.length}</p><p className="admin-stat__label">Hosts</p></div>
            <div className="admin-stat"><p className="admin-stat__value">{guests.length}</p><p className="admin-stat__label">Guests</p></div>
            <div className="admin-stat"><p className="admin-stat__value">{allListings.length}</p><p className="admin-stat__label">Listings</p></div>
            <div className="admin-stat"><p className="admin-stat__value">{allBookings.length}</p><p className="admin-stat__label">Bookings</p></div>
            <div className="admin-stat"><p className="admin-stat__value">{numeral(totalRevenue).format('$0,0')}</p><p className="admin-stat__label">Revenue</p></div>
          </div>

          {/* Admins table */}
          <div className="admin-section">
            <h2 className="admin-section__title">All admins ({admins.length})</h2>
            {admins.length === 0 ? (
              <p className="admin-empty">No admin accounts found. Make sure rukundo@gmail.com, songa@gmail.com, iradukunda@gmail.com are registered.</p>
            ) : (
              <div className="admin-table">
                <div className="admin-table__head" style={{ gridTemplateColumns: '1.5fr 2fr 1fr' }}>
                  <span>Name</span><span>Email</span><span>Type</span>
                </div>
                {admins.map((u: any) => {
                  const type = u.email === 'rukundo@gmail.com' ? 'Super Admin' :
                               u.email === 'songa@gmail.com' ? 'Booking Admin' : 'Listing Admin'
                  return (
                    <div key={u.id} className="admin-table__row" style={{ gridTemplateColumns: '1.5fr 2fr 1fr' }}>
                      <div className="admin-user-info">
                        {u.avatar ? <img src={u.avatar} alt="" className="admin-user-avatar" /> : <div className="admin-user-avatar-placeholder">{u.name?.charAt(0)}</div>}
                        <span className="admin-table__name">{u.name}</span>
                      </div>
                      <span className="admin-table__sub">{u.email}</span>
                      <span className="admin-table__role admin-table__role--admin">{type}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Hosts */}
          <div className="admin-section">
            <h2 className="admin-section__title">All hosts ({hosts.length})</h2>
            <div className="admin-table">
              <div className="admin-table__head" style={{ gridTemplateColumns: '1.5fr 2fr 1fr 1fr 120px' }}>
                <span>Name</span><span>Email</span><span>Phone</span><span>Listings</span><span>Action</span>
              </div>
              {hosts.map((u: any) => (
                <div key={u.id} className="admin-table__row" style={{ gridTemplateColumns: '1.5fr 2fr 1fr 1fr 120px' }}>
                  <div className="admin-user-info">
                    {u.avatar ? <img src={u.avatar} alt="" className="admin-user-avatar" /> : <div className="admin-user-avatar-placeholder">{u.name?.charAt(0)}</div>}
                    <span className="admin-table__name">{u.name}</span>
                  </div>
                  <span className="admin-table__sub">{u.email}</span>
                  <span className="admin-table__sub">{u.phone ?? '—'}</span>
                  <span className="admin-table__sub">{allListings.filter((l: any) => l.hostId === u.id || l.host?.id === u.id).length}</span>
                  <button className="admin-btn admin-btn--ban" onClick={() => { if (confirm(`Remove ${u.name}?`)) deleteUser.mutate(u.id) }} disabled={deleteUser.isPending}>Remove</button>
                </div>
              ))}
            </div>
          </div>

          {/* Guests */}
          <div className="admin-section">
            <h2 className="admin-section__title">All guests ({guests.length})</h2>
            <div className="admin-table">
              <div className="admin-table__head" style={{ gridTemplateColumns: '1.5fr 2fr 1fr 1fr 120px' }}>
                <span>Name</span><span>Email</span><span>Phone</span><span>Bookings</span><span>Action</span>
              </div>
              {guests.map((u: any) => (
                <div key={u.id} className="admin-table__row" style={{ gridTemplateColumns: '1.5fr 2fr 1fr 1fr 120px' }}>
                  <div className="admin-user-info">
                    {u.avatar ? <img src={u.avatar} alt="" className="admin-user-avatar" /> : <div className="admin-user-avatar-placeholder">{u.name?.charAt(0)}</div>}
                    <span className="admin-table__name">{u.name}</span>
                  </div>
                  <span className="admin-table__sub">{u.email}</span>
                  <span className="admin-table__sub">{u.phone ?? '—'}</span>
                  <span className="admin-table__sub">{allBookings.filter((b: any) => b.guestId === u.id || b.guest?.id === u.id).length}</span>
                  <button className="admin-btn admin-btn--ban" onClick={() => { if (confirm(`Remove ${u.name}?`)) deleteUser.mutate(u.id) }} disabled={deleteUser.isPending}>Remove</button>
                </div>
              ))}
            </div>
          </div>

          {/* All listings */}
          <div className="admin-section">
            <h2 className="admin-section__title">All listings ({allListings.length})</h2>
            <div className="admin-table">
              <div className="admin-table__head" style={{ gridTemplateColumns: '2fr 1.5fr 1fr 120px' }}>
                <span>Listing</span><span>Host</span><span>Price</span><span>Action</span>
              </div>
              {allListings.map((l: any) => (
                <div key={l.id} className="admin-table__row" style={{ gridTemplateColumns: '2fr 1.5fr 1fr 120px' }}>
                  <div className="admin-table__listing">
                    <img src={l.photos?.[0]?.url ?? '/placeholder.svg'} alt="" className="admin-table__img" />
                    <div><p className="admin-table__name">{l.title}</p><p className="admin-table__sub">{l.location}</p></div>
                  </div>
                  <div>
                    <p className="admin-table__name">{l.host?.name ?? usersById.get(l.hostId)?.name ?? '—'}</p>
                    <p className="admin-table__sub">{l.host?.email ?? usersById.get(l.hostId)?.email ?? ''}</p>
                  </div>
                  <span className="admin-table__sub">{numeral(l.pricePerNight).format('$0,0')}/night</span>
                  <button className="admin-btn admin-btn--reject" onClick={() => { if (confirm('Delete listing?')) deleteListing.mutate(l.id) }} disabled={deleteListing.isPending}>Delete</button>
                </div>
              ))}
            </div>
          </div>

          {/* All bookings */}
          <div className="admin-section">
            <h2 className="admin-section__title">All bookings ({allBookings.length})</h2>
            <div className="admin-table">
              <div className="admin-table__head" style={{ gridTemplateColumns: '1.5fr 1.5fr 2fr 1fr 1fr 100px' }}>
                <span>Guest</span><span>Listing</span><span>Dates</span><span>Total</span><span>Status</span><span>Action</span>
              </div>
              {allBookings.map((b: any) => (
                <div key={b.id} className="admin-table__row" style={{ gridTemplateColumns: '1.5fr 1.5fr 2fr 1fr 1fr 100px' }}>
                  <span className="admin-table__sub">{b.guest?.name ?? usersById.get(b.guestId)?.name ?? '—'}</span>
                  <span className="admin-table__sub">{b.listing?.title ?? '—'}</span>
                  <span className="admin-table__sub">{dayjs(b.checkIn).format('MMM D')} — {dayjs(b.checkOut).format('MMM D')}</span>
                  <span className="admin-table__sub">{numeral(b.totalPrice).format('$0,0')}</span>
                  <span className={clsx('admin-table__status', {
                    'admin-table__status--confirmed': b.status === 'CONFIRMED',
                    'admin-table__status--pending': b.status === 'PENDING',
                    'admin-table__status--cancelled': b.status === 'CANCELLED',
                  })}>{b.status}</span>
                  {b.status !== 'CANCELLED' && <button className="admin-btn admin-btn--reject" onClick={() => cancelBooking.mutate(b.id)} disabled={cancelBooking.isPending}>Cancel</button>}
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* ══ BOOKING ADMIN — guests + their bookings ONLY ══ */}
      {adminType === 'booking' && (
        <>
          <div className="admin-stats">
            <div className="admin-stat"><p className="admin-stat__value">{guests.length}</p><p className="admin-stat__label">Total guests</p></div>
            <div className="admin-stat"><p className="admin-stat__value">{allBookings.length}</p><p className="admin-stat__label">Total bookings</p></div>
            <div className="admin-stat"><p className="admin-stat__value">{allBookings.filter((b: any) => b.status === 'PENDING').length}</p><p className="admin-stat__label">Pending</p></div>
            <div className="admin-stat"><p className="admin-stat__value">{allBookings.filter((b: any) => b.status === 'CONFIRMED').length}</p><p className="admin-stat__label">Confirmed</p></div>
            <div className="admin-stat"><p className="admin-stat__value">{numeral(totalRevenue).format('$0,0')}</p><p className="admin-stat__label">Revenue</p></div>
          </div>

          <div className="admin-section">
            <h2 className="admin-section__title">All guests & their bookings ({guests.length})</h2>
            {guests.length === 0 ? (
              <p className="admin-empty">No guests found.</p>
            ) : (
              <div className="admin-guests-list">
                {guests.map((u: any) => {
                  const userBookings = allBookings.filter((b: any) => b.guestId === u.id || b.guest?.id === u.id)
                  return (
                    <div key={u.id} className="admin-guest-block">
                      <div className="admin-guest-header">
                        <div className="admin-user-info">
                          {u.avatar ? <img src={u.avatar} alt="" className="admin-user-avatar" /> : <div className="admin-user-avatar-placeholder">{u.name?.charAt(0)}</div>}
                          <div>
                            <p className="admin-table__name">{u.name}</p>
                            <p className="admin-table__sub">{u.email}{u.phone ? ` · ${u.phone}` : ''}</p>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <span className="admin-badge">{userBookings.length} bookings</span>
                          <button className="admin-btn admin-btn--ban" onClick={() => { if (confirm(`Remove guest ${u.name}?`)) deleteUser.mutate(u.id) }} disabled={deleteUser.isPending}>Remove</button>
                        </div>
                      </div>
                      {userBookings.length > 0 && (
                        <div className="admin-guest-bookings">
                          {userBookings.map((b: any) => (
                            <div key={b.id} className="admin-booking-row">
                              <div style={{ flex: 1 }}>
                                <p style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-dark)' }}>{b.listing?.title ?? 'Listing'}</p>
                                <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{b.listing?.location}</p>
                              </div>
                              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{dayjs(b.checkIn).format('MMM D')} — {dayjs(b.checkOut).format('MMM D, YYYY')}</span>
                              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--primary)' }}>{numeral(b.totalPrice).format('$0,0')}</span>
                              <span className={clsx('admin-table__status', {
                                'admin-table__status--confirmed': b.status === 'CONFIRMED',
                                'admin-table__status--pending': b.status === 'PENDING',
                                'admin-table__status--cancelled': b.status === 'CANCELLED',
                              })}>{b.status}</span>
                              {b.status !== 'CANCELLED' && (
                                <button className="admin-btn admin-btn--reject" style={{ fontSize: 11, padding: '3px 8px' }} onClick={() => cancelBooking.mutate(b.id)} disabled={cancelBooking.isPending}>Cancel</button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* ══ LISTING ADMIN — hosts + their listings ONLY ══ */}
      {adminType === 'listing' && (
        <>
          <div className="admin-stats">
            <div className="admin-stat"><p className="admin-stat__value">{hosts.length}</p><p className="admin-stat__label">Total hosts</p></div>
            <div className="admin-stat"><p className="admin-stat__value">{allListings.length}</p><p className="admin-stat__label">Total listings</p></div>
            <div className="admin-stat"><p className="admin-stat__value">{allListings.filter((l: any) => l.rating && l.rating >= 4.7).length}</p><p className="admin-stat__label">Superhost listings</p></div>
          </div>

          <div className="admin-section">
            <h2 className="admin-section__title">All hosts & their listings ({hosts.length})</h2>
            {hosts.length === 0 ? (
              <p className="admin-empty">No hosts found.</p>
            ) : (
              <div className="admin-guests-list">
                {hosts.map((u: any) => {
                  const hostListings = allListings.filter((l: any) => l.hostId === u.id || l.host?.id === u.id)
                  return (
                    <div key={u.id} className="admin-guest-block">
                      <div className="admin-guest-header">
                        <div className="admin-user-info">
                          {u.avatar ? <img src={u.avatar} alt="" className="admin-user-avatar" /> : <div className="admin-user-avatar-placeholder">{u.name?.charAt(0)}</div>}
                          <div>
                            <p className="admin-table__name">{u.name}</p>
                            <p className="admin-table__sub">{u.email}{u.phone ? ` · ${u.phone}` : ''}</p>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <span className="admin-badge">{hostListings.length} listings</span>
                          <button className="admin-btn admin-btn--ban" onClick={() => { if (confirm(`Remove host ${u.name}?`)) deleteUser.mutate(u.id) }} disabled={deleteUser.isPending}>Remove</button>
                        </div>
                      </div>
                      {hostListings.length > 0 && (
                        <div className="admin-host-listings">
                          {hostListings.map((l: any) => (
                            <div key={l.id} className="admin-listing-row">
                              <img src={l.photos?.[0]?.url ?? '/placeholder.svg'} alt="" className="admin-listing-img" />
                              <div style={{ flex: 1 }}>
                                <p style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-dark)' }}>{l.title}</p>
                                <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{l.location} · {l.type} · {numeral(l.pricePerNight).format('$0,0')}/night</p>
                                {l.rating && <p style={{ fontSize: 12, color: '#f59e0b' }}>⭐ {l.rating.toFixed(1)}{l.rating >= 4.7 ? ' · 🏅 Superhost' : ''}</p>}
                              </div>
                              <button className="admin-btn admin-btn--reject" onClick={() => { if (confirm(`Delete "${l.title}"?`)) deleteListing.mutate(l.id) }} disabled={deleteListing.isPending}>Delete</button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}