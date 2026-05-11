import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'

export function useToggleSaved() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: number) => {
      const saved = JSON.parse(localStorage.getItem('zuri_saved') ?? '[]') as number[]
      if (saved.includes(id)) {
        localStorage.setItem('zuri_saved', JSON.stringify(saved.filter((s) => s !== id)))
      } else {
        localStorage.setItem('zuri_saved', JSON.stringify([...saved, id]))
      }
      return id
    },

    onMutate: async (id: number) => {
      await queryClient.cancelQueries({ queryKey: ['saved'] })

      const previous = queryClient.getQueryData<number[]>(['saved'])

      queryClient.setQueryData<number[]>(['saved'], (old = []) =>
        old.includes(id) ? old.filter((x) => x !== id) : [...old, id]
      )

      return { previous }
    },

    onError: (_err, _id, context) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(['saved'], context.previous)
      }
      toast.error('Failed to update saved listings')
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['saved'] })
    },
  })
}