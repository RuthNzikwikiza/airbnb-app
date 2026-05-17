import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'

interface BookingPayload {
  listingId: string
  checkIn: string
  checkOut: string
  guests: number
  totalPrice?: number
}

interface Booking {
  id: string
  listingId: string
  guestId: string
  checkIn: string
  checkOut: string
  totalPrice: number
  status: string
}

export function useCreateBooking() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: (data: BookingPayload) =>
      api.post<Booking>('/api/v1/bookings', data),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] })
      toast('Booking confirmed!')
      navigate('/bookings')
    },

    onError: (error: Error) => {
      toast.error(error.message)
    },
  })
}