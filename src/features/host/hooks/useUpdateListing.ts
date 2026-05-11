import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'

export function useUpdateListing() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Record<string, unknown>> }) =>
      api.put(`/api/v1/listings/${id}`, data),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['host', 'listings'] })
      queryClient.invalidateQueries({ queryKey: ['listings'] })
      toast('Listing updated!')
      navigate('/host')
    },

    onError: (error: Error) => {
      toast.error(error.message)
    },
  })
}