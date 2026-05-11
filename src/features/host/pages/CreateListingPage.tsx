import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { listingSchema } from '../schemas/listing'
import type { ListingFormData } from '../schemas/listing'
import { useCreateListing } from '../hooks/useCreateListing'
import { useNavigate } from 'react-router-dom'
import './CreateListingPage.css'

export function CreateListingPage() {
  const createListing = useCreateListing()
  const navigate = useNavigate()

  const { register, handleSubmit, formState: { errors } } = useForm<ListingFormData>({
    resolver: zodResolver(listingSchema),
    defaultValues: { available: true, category: 'city' },
  })

  function onSubmit(data: ListingFormData) {
    const formData = new FormData()
    formData.append('title', data.title)
    formData.append('location', data.location)
    formData.append('pricePerNight', String(data.pricePerNight))
    formData.append('category', data.category)
    formData.append('available', String(data.available))
    formData.append('availableFrom', data.availableFrom)

    const fileInput = document.getElementById('image-upload') as HTMLInputElement
    if (fileInput?.files?.[0]) {
      formData.append('image', fileInput.files[0])
    }

    createListing.mutate(formData)
  }

  return (
    <div className="create-listing-page">
      <div className="create-listing-header">
        <button className="create-listing-back" onClick={() => navigate('/host')}>
          ← Back
        </button>
        <h1>Create New Listing</h1>
      </div>

      <form className="create-listing-form" onSubmit={handleSubmit(onSubmit)}>
        <div className="create-listing-field">
          <label>Title</label>
          <input {...register('title')} className="create-listing-input" placeholder="Beautiful apartment in Kigali" />
          {errors.title && <p className="create-listing-error">{errors.title.message}</p>}
        </div>

        <div className="create-listing-field">
          <label>Location</label>
          <input {...register('location')} className="create-listing-input" placeholder="Kigali, Rwanda" />
          {errors.location && <p className="create-listing-error">{errors.location.message}</p>}
        </div>

        <div className="create-listing-row">
          <div className="create-listing-field">
            <label>Price per night ($)</label>
            <input
              type="number"
              {...register('pricePerNight', { valueAsNumber: true })}
              className="create-listing-input"
              placeholder="100"
            />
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

        <div className="create-listing-field">
          <label>Listing image</label>
          <input type="file" id="image-upload" accept="image/*" className="create-listing-input" />
        </div>

        {createListing.isError && (
          <p className="create-listing-error">{(createListing.error as Error).message}</p>
        )}

        <div className="create-listing-actions">
          <button type="button" className="create-listing-btn create-listing-btn--secondary" onClick={() => navigate('/host')}>
            Cancel
          </button>
          <button type="submit" className="create-listing-btn create-listing-btn--primary" disabled={createListing.isPending}>
            {createListing.isPending ? 'Creating...' : 'Create Listing'}
          </button>
        </div>
      </form>
    </div>
  )
}