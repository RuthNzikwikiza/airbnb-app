import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import toast from 'react-hot-toast'

export function useDeleteListing() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => api.delete(`/api/v1/listings/${id}`),

    onMutate: async (id: number) => {
      await queryClient.cancelQueries({ queryKey: ['host', 'listings'] })
      const previous = queryClient.getQueryData(['host', 'listings'])
      queryClient.setQueryData<any>(['host', 'listings'], (old: any) => ({
        ...old,
        data: old?.data?.filter((l: any) => l.id !== id) ?? [],
      }))
      return { previous }
    },

    onError: (_err, _id, context) => {
      queryClient.setQueryData(['host', 'listings'], context?.previous)
      toast.error('Failed to delete listing')
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['host', 'listings'] })
      queryClient.invalidateQueries({ queryKey: ['listings'] })
    },

    onSuccess: () => toast('Listing deleted'),
  })
}