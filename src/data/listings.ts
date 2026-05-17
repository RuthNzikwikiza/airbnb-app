import type { Listing } from '../types'

export const listings: Listing[] = [
  {
    id: '1',
    title: 'Cozy Apartment in Kigali',
    description: 'A comfortable apartment in the heart of Kigali',
    location: 'Kigali, Rwanda',
    pricePerNight: 75,
    guests: 2,
    type: 'apartment',
    amenities: ['WiFi', 'Kitchen'],
    rating: 4.8,
    hostId: 'host1'
  },
  {
    id: '2',
    title: 'Spacious Family House',
    description: 'Perfect for families with plenty of space',
    location: 'Kigali, Rwanda',
    pricePerNight: 150,
    guests: 6,
    type: 'house',
    amenities: ['WiFi', 'Kitchen', 'Parking'],
    rating: 4.6,
    hostId: 'host2'
  },
  {
    id: '3',
    title: 'Luxury Villa with Pool',
    description: 'Stunning villa with private pool',
    location: 'Gisenyi, Rwanda',
    pricePerNight: 300,
    guests: 8,
    type: 'villa',
    amenities: ['WiFi', 'Kitchen', 'Pool', 'Parking'],
    rating: 4.97,
    hostId: 'host3'
  },
  {
    id: '4',
    title: 'Mountain Cabin Retreat',
    description: 'Peaceful cabin in the mountains',
    location: 'Musanze, Rwanda',
    pricePerNight: 120,
    guests: 4,
    type: 'cabin',
    amenities: ['WiFi', 'Kitchen', 'Fireplace'],
    rating: 4.75,
    hostId: 'host4'
  },
  {
    id: '5',
    title: 'Lakeside Cottage',
    description: 'Charming cottage by the lake',
    location: 'Kibuye, Rwanda',
    pricePerNight: 95,
    guests: 4,
    type: 'cottage',
    amenities: ['WiFi', 'Kitchen', 'Lake view'],
    rating: 4.9,
    hostId: 'host5'
  }
]