export interface Listing {
  id: string
  title: string
  description: string
  location: string
  pricePerNight: number
  guests: number
  type: string
  amenities: string[]
  rating: number | null
  hostId: string
  host?: { id: string; name: string; email: string }
  photos?: Array<{ url: string; publicId: string }>
}

export interface Booking {
  id: string
  checkIn: string
  checkOut: string
  totalPrice: number
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED'
  listingId: string
  guestId: string
  listing?: Listing
  guest?: { id: string; name: string; email: string }
}

export interface User {
  id: string
  name: string
  email: string
  username: string
  phone?: string
  role: 'ADMIN' | 'HOST' | 'GUEST'
  avatar?: string | null
  bio?: string | null
}