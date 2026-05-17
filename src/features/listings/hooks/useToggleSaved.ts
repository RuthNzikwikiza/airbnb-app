import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../auth/context/AuthContext'
import { toggleSavedListingId } from '../../../lib/savedListingsStorage'
import toast from 'react-hot-toast'

export function useToggleSaved() {
  const queryClient = useQueryClient()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async (id: number) => {
      toggleSavedListingId(String(id), user?.id)
      return id
    },

    onMutate: async (id: number) => {
      await queryClient.cancelQueries({ queryKey: ['saved', user?.id] })

      const previous = queryClient.getQueryData<number[]>(['saved', user?.id])

      queryClient.setQueryData<number[]>(['saved', user?.id], (old = []) =>
        old.includes(id) ? old.filter((x) => x !== id) : [...old, id]
      )

      return { previous }
    },

    onError: (_err, _id, context) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(['saved', user?.id], context.previous)
      }
      toast.error('Failed to update saved listings')
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['saved', user?.id] })
    },
  })
}