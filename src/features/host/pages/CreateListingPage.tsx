import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { api } from '../../../lib/api'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import './CreateListingPage.css'

const schema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters'),
  description: z.string().min(20, 'Description must be at least 20 characters'),
  location: z.string().min(3, 'Location is required'),
  pricePerNight: z.number().min(1, 'Price must be at least $1'),
  guests: z.number().min(1).max(20),
  type: z.enum(['apartment', 'house', 'villa', 'cabin', 'studio', 'loft']),
  amenities: z.string().optional(),
})

type FormData = z.infer<typeof schema>
async function uploadListingPhotos(
  path: string,
  files: File[],
  setUploadStatus: (status: string | null) => void,
  setUploadProgress: (progress: number) => void
) {
  setUploadStatus('Uploading photos...')
  setUploadProgress(0)

  const formData = new FormData()

  files.forEach((file) => {
    formData.append('photos', file, file.name)
  })

  try {
    await api.upload(path, formData)

    setUploadProgress(100)
    setUploadStatus('Photos uploaded successfully')
  } catch (error) {
    console.error(error)
    setUploadStatus('Upload failed')
    throw error
  }
}
export function CreateListingPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [photos, setPhotos] = useState<File[]>([])
  const [previews, setPreviews] = useState<string[]>([])
  const [uploadStatus, setUploadStatus] = useState<string | null>(null)
  const [uploadProgress, setUploadProgress] = useState<number>(0)

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { type: 'apartment', guests: 2, pricePerNight: 50 },
  })

  const createListing = useMutation({
    mutationFn: async (data: FormData) => {
      setUploadStatus('Creating listing...')
      setUploadProgress(10)

      const listing = await api.post('/api/v1/listings', {
        ...data,
        amenities: data.amenities ? data.amenities.split(',').map(a => a.trim()).filter(Boolean) : [],
      })

      const createdId =
        (listing as any)?.id ??
        (listing as any)?._id ??
        (listing as any)?.data?.id ??
        (listing as any)?.listing?.id

      if (photos.length > 0) {
        if (!createdId) {
          throw new Error('Listing was created but no ID was returned. Cannot upload photos.')
        }
        await uploadListingPhotos(`/api/v1/listings/${createdId}/photos`, photos, setUploadStatus, setUploadProgress)
      }

      setUploadProgress(100)
      setUploadStatus('Listing created successfully')
      return listing
    },
    onSuccess: () => {
      // Invalidate listings caches (both public and host-scoped)
      queryClient.invalidateQueries({ queryKey: ['listings'] })
      queryClient.invalidateQueries({ queryKey: ['host', 'listings'] })
      toast('Listing created!')
      navigate('/host')
    },
    onError: (e: Error) => {
      toast.error(e.message)
      setUploadStatus(e.message)
    },
  })

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    if (photos.length + files.length > 5) { toast.error('Maximum 5 photos'); return }
    const valid = files.filter(f => f.size <= 5 * 1024 * 1024)
    if (valid.length < files.length) toast.error('Some files exceed 5MB and were skipped')
    setPhotos(prev => [...prev, ...valid])
    setPreviews(prev => [...prev, ...valid.map(f => URL.createObjectURL(f))])
  }

  function removePhoto(index: number) {
    setPhotos(prev => prev.filter((_, i) => i !== index))
    setPreviews(prev => prev.filter((_, i) => i !== index))
  }

  return (
    <div className="create-listing-page">
      <div className="create-listing-header">
        <button className="create-listing-back" onClick={() => navigate('/host')}>← Back</button>
        <h1>Create New Listing</h1>
      </div>

      <form className="create-listing-form" onSubmit={handleSubmit((data) => createListing.mutate(data))}>

        {/* Photos upload */}
        <div className="create-listing-section">
          <h2>Photos (up to 5)</h2>
          <div className="create-listing-photos">
            {previews.map((p, i) => (
              <div key={i} className="create-listing-photo-wrap">
                <img src={p} alt={`Photo ${i + 1}`} className="create-listing-photo" />
                <button type="button" className="create-listing-photo-remove" onClick={() => removePhoto(i)}>✕</button>
                {i === 0 && <span className="create-listing-photo-main">Main</span>}
              </div>
            ))}
            {photos.length < 5 && (
              <label className="create-listing-photo-add">
                <span>+ Add photo</span>
                <input type="file" accept="image/*" multiple onChange={handlePhotoChange} style={{ display: 'none' }} />
              </label>
            )}
          </div>
          {uploadStatus && (
            <div className="create-listing-upload-status">
              <p>{uploadStatus}</p>
              {uploadProgress > 0 && (
                <progress value={uploadProgress} max={100}>{uploadProgress}%</progress>
              )}
            </div>
          )}
        </div>

        {/* Basic info */}
        <div className="create-listing-section">
          <h2>Basic information</h2>

          <div className="create-listing-field">
            <label>Title</label>
            <input {...register('title')} className="create-listing-input" placeholder="Beautiful apartment in Kigali" />
            {errors.title && <p className="create-listing-error">{errors.title.message}</p>}
          </div>

          <div className="create-listing-field">
            <label>Description</label>
            <textarea {...register('description')} className="create-listing-input create-listing-textarea" placeholder="Describe your place..." rows={4} />
            {errors.description && <p className="create-listing-error">{errors.description.message}</p>}
          </div>

          <div className="create-listing-field">
            <label>Location</label>
            <input {...register('location')} className="create-listing-input" placeholder="Kigali, Rwanda" />
            {errors.location && <p className="create-listing-error">{errors.location.message}</p>}
          </div>

          <div className="create-listing-row">
            <div className="create-listing-field">
              <label>Type</label>
              <select {...register('type')} className="create-listing-input">
                <option value="apartment">Apartment</option>
                <option value="house">House</option>
                <option value="villa">Villa</option>
                <option value="cabin">Cabin</option>
                <option value="studio">Studio</option>
                <option value="loft">Loft</option>
              </select>
            </div>

            <div className="create-listing-field">
              <label>Price per night ($)</label>
              <input type="number" {...register('pricePerNight', { valueAsNumber: true })} className="create-listing-input" />
              {errors.pricePerNight && <p className="create-listing-error">{errors.pricePerNight.message}</p>}
            </div>

            <div className="create-listing-field">
              <label>Max guests</label>
              <input type="number" {...register('guests', { valueAsNumber: true })} className="create-listing-input" min={1} max={20} />
            </div>
          </div>

          <div className="create-listing-field">
            <label>Amenities</label>
            <input {...register('amenities')} className="create-listing-input" placeholder="WiFi, Pool, Parking, AC, Kitchen" />
          </div>
        </div>

        {createListing.isError && (
          <p className="create-listing-error">{(createListing.error as Error).message}</p>
        )}

        <div className="create-listing-actions">
          <button type="button" className="create-listing-btn create-listing-btn--secondary" onClick={() => navigate('/host')}>Cancel</button>
          <button type="submit" className="create-listing-btn create-listing-btn--primary" disabled={createListing.isPending}>
            {createListing.isPending ? 'Creating...' : 'Create Listing'}
          </button>
        </div>
      </form>
    </div>
  )
}