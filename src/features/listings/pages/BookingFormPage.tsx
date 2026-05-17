import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useListing } from '../hooks/useListing'
import { useCreateBooking } from '../../bookings/hooks/useCreateBooking'
import { datesSchema, personalSchema, paymentSchema } from '../../bookings/schemas/booking'
import type { DatesData, PersonalData, PaymentData } from '../../bookings/schemas/booking'
import { Spinner } from '../../../shared/components/Spinner'
import dayjs from 'dayjs'
import numeral from 'numeral'
import { api } from '../../../lib/api'
import toast from 'react-hot-toast'
import './BookingFormPage.css'

const PLACEHOLDER_IMAGE = '/placeholder.svg'

type Step = 1 | 2 | 3 | 4

export function BookingFormPage() {
  const { id } = useParams<{ id: string }>()
  const { data: listing, isLoading } = useListing(id)
  const createBooking = useCreateBooking()
  const navigate = useNavigate()

  const [step, setStep] = useState<Step>(1)
  const [datesData, setDatesData] = useState<DatesData | null>(null)
  const [personalData, setPersonalData] = useState<PersonalData | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)

  const datesForm = useForm<DatesData>({ resolver: zodResolver(datesSchema) })
  const personalForm = useForm<PersonalData>({ resolver: zodResolver(personalSchema) })
  const paymentForm = useForm<PaymentData>({ resolver: zodResolver(paymentSchema) })

  if (isLoading) return <Spinner />
  if (!listing) return <div className="booking-not-found">Listing not found.</div>
  const nights = datesData
    ? dayjs(datesData.checkOut).diff(dayjs(datesData.checkIn), 'day')
    : 0
  const nightlyPrice = listing.pricePerNight ?? 0
  const totalPrice = nights * nightlyPrice
  const img = listing.photos?.[0]?.url ?? PLACEHOLDER_IMAGE

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      personalForm.setError('root', { message: 'Photo must be under 5MB' })
      return
    }
    setPhotoPreview(URL.createObjectURL(file))
  }

  async function handleConfirm() {
    if (!datesData || !listing) return

    // Pre-flight availability check: try listing-specific bookings endpoint, fallback to global bookings
    try {
      let existing: any[] = []
      try {
        const resp = await api.get<any[]>(`/api/v1/listings/${listing.id}/bookings`)
        existing = (resp as any).data ?? resp
      } catch {
        const resp = await api.get<any[]>('/api/v1/bookings?limit=500')
        existing = (resp as any[] ?? []).filter(b => (b.listingId === listing.id || b.listing?.id === listing.id || String(b.listingId) === String(listing.id)))
      }

      const overlap = existing.some(b => {
        if (!b.checkIn || !b.checkOut) return false
        return b.status !== 'CANCELLED' && (
          dayjs(datesData.checkIn).isBefore(dayjs(b.checkOut)) && dayjs(datesData.checkOut).isAfter(dayjs(b.checkIn))
        )
      })
      if (overlap) {
        toast.error('Selected dates are no longer available. Please choose different dates.')
        setStep(1)
        return
      }
    } catch (e) {
      // ignore availability check failure and proceed
    }

    createBooking.mutate({
      listingId: listing.id,
      checkIn: datesData.checkIn,
      checkOut: datesData.checkOut,
      guests: datesData.guests,
      totalPrice,
    })
  }

  return (
    <div className="booking-form-page">
      <div className="booking-progress">
        {[1, 2, 3, 4].map((s) => (
          <div key={s} className={`booking-progress__step ${step >= s ? 'booking-progress__step--active' : ''}`}>
            <div className="booking-progress__dot">{s}</div>
            <span>{['Dates', 'Info', 'Payment', 'Confirm'][s - 1]}</span>
          </div>
        ))}
      </div>

      <div className="booking-form-wrap">
        <div className="booking-listing-summary">
          <img src={img} alt={listing.title} className="booking-listing-summary__img" />
          <div>
            <h3>{listing.title}</h3>
            <p>{listing.location}</p>
            <p className="booking-listing-summary__price">
              {numeral(nightlyPrice).format('$0,0')} / night
            </p>
          </div>
        </div>
        {step === 1 && (
          <form className="booking-step" onSubmit={datesForm.handleSubmit((data) => { setDatesData(data); setStep(2) })}>
            <h2>Choose your dates</h2>
            <div className="booking-field">
              <label>Check-in</label>
              <input type="date" {...datesForm.register('checkIn')} className="booking-input" min={dayjs().add(1, 'day').format('YYYY-MM-DD')} />
              {datesForm.formState.errors.checkIn && <p className="booking-error">{datesForm.formState.errors.checkIn.message}</p>}
            </div>
            <div className="booking-field">
              <label>Check-out</label>
              <input type="date" {...datesForm.register('checkOut')} className="booking-input" />
              {datesForm.formState.errors.checkOut && <p className="booking-error">{datesForm.formState.errors.checkOut.message}</p>}
            </div>
            <div className="booking-field">
              <label>Guests</label>
              <input type="number" {...datesForm.register('guests', { valueAsNumber: true })} className="booking-input" min={1} max={16} defaultValue={1} />
              {datesForm.formState.errors.guests && <p className="booking-error">{datesForm.formState.errors.guests.message}</p>}
            </div>
            <div className="booking-actions">
              <button type="button" className="booking-btn booking-btn--secondary" onClick={() => navigate(-1)}>Back</button>
              <button type="submit" className="booking-btn booking-btn--primary">Continue</button>
            </div>
          </form>
        )}
        {step === 2 && (
          <form className="booking-step" onSubmit={personalForm.handleSubmit((data) => { setPersonalData(data); setStep(3) })}>
            <h2>Your information</h2>
            <div className="booking-field">
              <label>Full name</label>
              <input {...personalForm.register('name')} className="booking-input" placeholder="Your full name" />
              {personalForm.formState.errors.name && <p className="booking-error">{personalForm.formState.errors.name.message}</p>}
            </div>
            <div className="booking-field">
              <label>Email</label>
              <input type="email" {...personalForm.register('email')} className="booking-input" placeholder="you@example.com" />
              {personalForm.formState.errors.email && <p className="booking-error">{personalForm.formState.errors.email.message}</p>}
            </div>
            <div className="booking-field">
              <label>Phone</label>
              <input {...personalForm.register('phone')} className="booking-input" placeholder="+250788000000" />
              {personalForm.formState.errors.phone && <p className="booking-error">{personalForm.formState.errors.phone.message}</p>}
            </div>
            <div className="booking-field">
              <label>Profile photo (optional, max 5MB)</label>
              <input type="file" accept="image/*" onChange={handlePhotoChange} className="booking-input" />
              {photoPreview && <img src={photoPreview} alt="Preview" className="booking-photo-preview" />}
              {personalForm.formState.errors.root && <p className="booking-error">{personalForm.formState.errors.root.message}</p>}
            </div>
            <div className="booking-actions">
              <button type="button" className="booking-btn booking-btn--secondary" onClick={() => setStep(1)}>Back</button>
              <button type="submit" className="booking-btn booking-btn--primary">Continue</button>
            </div>
          </form>
        )}

        {/* Step 3 — Payment */}
        {step === 3 && (
          <form className="booking-step" onSubmit={paymentForm.handleSubmit(() => { setStep(4) })}>
            <h2>Payment details</h2>
            <p className="booking-mock-note">This is a mock payment — no real charge will occur.</p>
            <div className="booking-field">
              <label>Card number (16 digits)</label>
              <input {...paymentForm.register('card')} className="booking-input" placeholder="1234567890123456" maxLength={16} />
              {paymentForm.formState.errors.card && <p className="booking-error">{paymentForm.formState.errors.card.message}</p>}
            </div>
            <div className="booking-row">
              <div className="booking-field">
                <label>Expiry (MM/YY)</label>
                <input {...paymentForm.register('expiry')} className="booking-input" placeholder="12/27" />
                {paymentForm.formState.errors.expiry && <p className="booking-error">{paymentForm.formState.errors.expiry.message}</p>}
              </div>
              <div className="booking-field">
                <label>CVV</label>
                <input {...paymentForm.register('cvv')} className="booking-input" placeholder="123" maxLength={3} />
                {paymentForm.formState.errors.cvv && <p className="booking-error">{paymentForm.formState.errors.cvv.message}</p>}
              </div>
            </div>
            <div className="booking-actions">
              <button type="button" className="booking-btn booking-btn--secondary" onClick={() => setStep(2)}>Back</button>
              <button type="submit" className="booking-btn booking-btn--primary">Continue</button>
            </div>
          </form>
        )}
        {step === 4 && datesData && personalData && (
          <div className="booking-step">
            <h2>Confirm your booking</h2>
            <div className="booking-summary">
              <div className="booking-summary__row"><span>Listing</span><span>{listing.title}</span></div>
              <div className="booking-summary__row"><span>Location</span><span>{listing.location}</span></div>
              <div className="booking-summary__row"><span>Check-in</span><span>{dayjs(datesData.checkIn).format('MMM D, YYYY')}</span></div>
              <div className="booking-summary__row"><span>Check-out</span><span>{dayjs(datesData.checkOut).format('MMM D, YYYY')}</span></div>
              <div className="booking-summary__row"><span>Nights</span><span>{nights}</span></div>
              <div className="booking-summary__row"><span>Guests</span><span>{datesData.guests}</span></div>
              <div className="booking-summary__row"><span>Guest name</span><span>{personalData.name}</span></div>
              <div className="booking-summary__row"><span>Email</span><span>{personalData.email}</span></div>
              <div className="booking-summary__row booking-summary__row--total"><span>Total</span><span>{numeral(totalPrice).format('$0,0')}</span></div>
            </div>
            <div className="booking-actions">
              <button className="booking-btn booking-btn--secondary" onClick={() => setStep(3)}>Back</button>
              <button
                className="booking-btn booking-btn--primary"
                onClick={handleConfirm}
                disabled={createBooking.isPending}
              >
                {createBooking.isPending ? 'Confirming...' : 'Confirm Booking'}
              </button>
            </div>
            {createBooking.isError && (
              <p className="booking-error">{(createBooking.error as Error).message}</p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}