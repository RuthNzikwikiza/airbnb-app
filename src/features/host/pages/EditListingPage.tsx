import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { listingSchema } from '../schemas/listing'
import type { ListingFormData } from '../schemas/listing'
import { useUpdateListing } from '../hooks/useUpdateListing'
import { useListing } from '../../listings/hooks/useListing'
import { useParams, useNavigate } from 'react-router-dom'
import { Spinner } from '../../../shared/components/Spinner'
import './CreateListingPage.css'

export function EditListingPage() {
  const { id } = useParams<{ id: string }>()
  const { data: listing, isLoading } = useListing(id)
  const updateListing = useUpdateListing()
  const navigate = useNavigate()

  const { register, handleSubmit, formState: { errors } } = useForm<ListingFormData>({
    resolver: zodResolver(listingSchema),
    values: listing ? {
      title: listing.title,
      location: listing.location,
      pricePerNight: listing.pricePerNight ?? listing.price ?? 0,
      category: listing.category,
      available: listing.available,
      availableFrom: listing.availableFrom?.split('T')[0] ?? '',
    } : undefined,
  })

  if (isLoading) return <Spinner />
  if (!listing) return <div>Listing not found</div>

  function onSubmit(data: ListingFormData) {
    updateListing.mutate({ id: listing!.id, data })
  }

  return (
    <div className="create-listing-page">
      <div className="create-listing-header">
        <button className="create-listing-back" onClick={() => navigate('/host')}>← Back</button>
        <h1>Edit Listing</h1>
      </div>

      <form className="create-listing-form" onSubmit={handleSubmit(onSubmit)}>
        <div className="create-listing-field">
          <label>Title</label>
          <input {...register('title')} className="create-listing-input" />
          {errors.title && <p className="create-listing-error">{errors.title.message}</p>}
        </div>

        <div className="create-listing-field">
          <label>Location</label>
          <input {...register('location')} className="create-listing-input" />
          {errors.location && <p className="create-listing-error">{errors.location.message}</p>}
        </div>

        <div className="create-listing-row">
          <div className="create-listing-field">
            <label>Price per night ($)</label>
            <input type="number" {...register('pricePerNight', { valueAsNumber: true })} className="create-listing-input" />
            {errors.pricePerNight && <p className="create-listing-error">{errors.pricePerNight.message}</p>}
          </div>
          <div className="create-listing-field">
            <label>Category</label>
            <select {...register('category')} className="create-listing-input">
              <option value="city">City</option>
              <option value="beach">Beach</option>
              <option value="mountain">Mountain</option>
              <option value="countryside">Countryside</option>
            </select>
          </div>
        </div>

        <div className="create-listing-field">
          <label>Available from</label>
          <input type="date" {...register('availableFrom')} className="create-listing-input" />
          {errors.availableFrom && <p className="create-listing-error">{errors.availableFrom.message}</p>}
        </div>

        <div className="create-listing-field">
          <label>
            <input type="checkbox" {...register('available')} style={{ marginRight: 8 }} />
            Available for booking
          </label>
        </div>

        {updateListing.isError && (
          <p className="create-listing-error">{(updateListing.error as Error).message}</p>
        )}

        <div className="create-listing-actions">
          <button type="button" className="create-listing-btn create-listing-btn--secondary" onClick={() => navigate('/host')}>
            Cancel
          </button>
          <button type="submit" className="create-listing-btn create-listing-btn--primary" disabled={updateListing.isPending}>
            {updateListing.isPending ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  )
}