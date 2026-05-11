import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'

export function useCreateListing() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: (data: FormData) =>
      fetch(`${import.meta.env.VITE_API_URL}/api/v1/listings`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('zuri_token')}`,
        },
        body: data,
      }).then((r) => r.json()),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['host', 'listings'] })
      queryClient.invalidateQueries({ queryKey: ['listings'] })
      toast('Listing created!')
      navigate('/host')
    },

    onError: (error: Error) => {
      toast.error(error.message)
    },
  })
}