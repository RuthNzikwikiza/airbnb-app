import { z } from 'zod'

export const listingSchema = z.object({
  title:         z.string().min(5, 'Title must be at least 5 characters'),
  location:      z.string().min(3, 'Location is required'),
  pricePerNight: z.number({ invalid_type_error: 'Price must be a number' }).min(1, 'Price must be at least $1'),
  category:      z.enum(['beach', 'mountain', 'city', 'countryside']),
  available:     z.boolean(),
  availableFrom: z.string().min(1, 'Available from date is required'),
})

export type ListingFormData = z.infer<typeof listingSchema>