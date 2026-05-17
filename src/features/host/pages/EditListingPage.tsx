import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { api } from '../../../lib/api'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useListing } from '../../listings/hooks/useListing'
import { useParams, useNavigate } from 'react-router-dom'
import { Spinner } from '../../../shared/components/Spinner'
import toast from 'react-hot-toast'
import './CreateListingPage.css'

const schema = z.object({
  title: z.string().min(5),
  description: z.string().min(10),
  location: z.string().min(3),
  pricePerNight: z.number().min(1),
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
export function EditListingPage() {
  const { id } = useParams<{ id: string }>()
  const { data: listing, isLoading } = useListing(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [newPhotos, setNewPhotos] = useState<File[]>([])
  const [newPreviews, setNewPreviews] = useState<string[]>([])

  const [uploadStatus, setUploadStatus] = useState<string | null>(null)
  const [uploadProgress, setUploadProgress] = useState<number>(0)

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    values: listing ? {
      title: listing.title,
      description: listing.description ?? '',
      location: listing.location,
      pricePerNight: listing.pricePerNight,
      guests: listing.guests,
      type: (listing.type as any) ?? 'apartment',
      amenities: listing.amenities?.join(', ') ?? '',
    } : undefined,
  })

  const updateListing = useMutation({
    mutationFn: async (data: FormData) => {
      setUploadStatus('Updating listing...')
      setUploadProgress(10)

      await api.put(`/api/v1/listings/${id}`, {
        ...data,
        amenities: data.amenities ? data.amenities.split(',').map(a => a.trim()).filter(Boolean) : [],
      })

      if (newPhotos.length > 0) {
        await uploadListingPhotos(`/api/v1/listings/${id}/photos`, newPhotos, setUploadStatus, setUploadProgress)
      }

      setUploadProgress(100)
      setUploadStatus('Listing updated successfully')
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['listings'] })
      queryClient.invalidateQueries({ queryKey: ['listing', id] })
      toast('Listing updated!')
      navigate('/dashboard')
    },
    onError: (e: Error) => {
      toast.error(e.message)
      setUploadStatus(e.message)
    },
  })

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    const current = (listing?.photos?.length ?? 0) + newPhotos.length
    if (current + files.length > 5) { toast.error('Maximum 5 photos total'); return }
    const valid = files.filter(f => f.size <= 5 * 1024 * 1024)
    setNewPhotos(prev => [...prev, ...valid])
    setNewPreviews(prev => [...prev, ...valid.map(f => URL.createObjectURL(f))])
  }

  if (isLoading) return <Spinner />
  if (!listing) return <div>Listing not found</div>

  const existingPhotos = listing.photos ?? []

  return (
    <div className="create-listing-page">
      <div className="create-listing-header">
        <button className="create-listing-back" onClick={() => navigate('/dashboard')}>← Back</button>
        <h1>Edit Listing</h1>
      </div>

      <form className="create-listing-form" onSubmit={handleSubmit((data) => updateListing.mutate(data))}>

        {/* Photos */}
        <div className="create-listing-section">
          <h2>Photos</h2>
          <div className="create-listing-photos">
            {existingPhotos.map((p: any, i: number) => (
              <div key={p.id} className="create-listing-photo-wrap">
                <img src={p.url} alt={`Photo ${i + 1}`} className="create-listing-photo" />
                {i === 0 && <span className="create-listing-photo-main">Main</span>}
              </div>
            ))}
            {newPreviews.map((p: string, i: number) => (
              <div key={`new-${i}`} className="create-listing-photo-wrap">
                <img src={p} alt={`New ${i + 1}`} className="create-listing-photo" />
                <span className="create-listing-photo-main" style={{ background: '#16a34a' }}>New</span>
              </div>
            ))}
            {existingPhotos.length + newPhotos.length < 5 && (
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
            <input {...register('title')} className="create-listing-input" />
            {errors.title && <p className="create-listing-error">{errors.title.message}</p>}
          </div>

          <div className="create-listing-field">
            <label>Description</label>
            <textarea {...register('description')} className="create-listing-input create-listing-textarea" rows={4} />
            {errors.description && <p className="create-listing-error">{errors.description.message}</p>}
          </div>

          <div className="create-listing-field">
            <label>Location</label>
            <input {...register('location')} className="create-listing-input" />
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
            </div>
            <div className="create-listing-field">
              <label>Max guests</label>
              <input type="number" {...register('guests', { valueAsNumber: true })} className="create-listing-input" min={1} max={20} />
            </div>
          </div>

          <div className="create-listing-field">
            <label>Amenities (comma separated)</label>
            <input {...register('amenities')} className="create-listing-input" placeholder="WiFi, Pool, Parking" />
          </div>
        </div>

        <div className="create-listing-actions">
          <button type="button" className="create-listing-btn create-listing-btn--secondary" onClick={() => navigate('/dashboard')}>Cancel</button>
          <button type="submit" className="create-listing-btn create-listing-btn--primary" disabled={updateListing.isPending}>
            {updateListing.isPending ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  )
}