import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeftIcon, InfoIcon } from '../components/Icons.jsx'
import {
  GRAIN_OPTIONS,
  LOCATIONS,
  grainInfo,
  sellerDisplayName,
} from '../lib/constants.js'
import { formatQty } from '../lib/format.js'
import { useAuth } from '../lib/auth.jsx'
import { useActions } from '../lib/data.jsx'

const EMPTY_FORM = {
  name: '',
  grain_type: '',
  quantity_kg: '',
  price_per_kg: '',
  location: '',
}

function FieldError({ id, message }) {
  if (!message) return null
  return (
    <p id={id} className="mt-1.5 text-sm font-semibold text-red-600">
      {message}
    </p>
  )
}

export default function AddListing() {
  const navigate = useNavigate()
  const auth = useAuth()
  const actions = useActions()
  const profileName = sellerDisplayName(auth.profile)
  const [form, setForm] = useState(() => ({
    ...EMPTY_FORM,
    name: profileName === 'GrainLink farmer' ? '' : profileName,
  }))
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const canSell =
    !auth.configured || ['seller', 'admin'].includes(auth.profile?.role)

  const update = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }))
    setErrors((prev) => ({ ...prev, [field]: '' }))
    setSubmitError('')
  }

  const validate = () => {
    const next = {}
    if (!auth.configured && !form.name.trim()) {
      next.name = 'Please enter your name or shop name.'
    }
    if (!grainInfo(form.grain_type) || !GRAIN_OPTIONS.some((g) => g.value === form.grain_type)) {
      next.grain_type = 'Please choose a grain type.'
    }
    const qty = Number(form.quantity_kg)
    if (!form.quantity_kg || !Number.isFinite(qty) || qty <= 0) {
      next.quantity_kg = 'Enter a quantity greater than 0 kg.'
    }
    const price = Number(form.price_per_kg)
    if (!form.price_per_kg || !Number.isFinite(price) || price <= 0) {
      next.price_per_kg = 'Enter a price greater than KES 0 per kg.'
    }
    if (!LOCATIONS.includes(form.location)) next.location = 'Please choose a location.'
    return next
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    setSubmitError('')
    try {
      const listing = await actions.addListing({
        name: auth.configured ? profileName : form.name,
        grain_type: form.grain_type,
        quantity_kg: Number(form.quantity_kg),
        price_per_kg: Number(form.price_per_kg),
        location: form.location,
      })
      navigate(`/listing/${listing.id}`, { state: { justAdded: true } })
    } catch (err) {
      setSubmitError(err?.message || 'Could not add the listing. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const previewName = auth.configured ? profileName : form.name.trim()
  const previewGrain = GRAIN_OPTIONS.find((g) => g.value === form.grain_type)?.label
  const previewQty = form.quantity_kg && Number(form.quantity_kg) > 0 ? formatQty(form.quantity_kg) : ''
  const previewPrice =
    form.price_per_kg && Number(form.price_per_kg) > 0 ? formatQty(form.price_per_kg) : ''

  return (
    <div className="mx-auto max-w-xl">
      <Link
        to="/"
        className="mb-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl pr-3 text-sm font-bold text-brand-700 hover:bg-brand-50"
      >
        <ArrowLeftIcon className="h-5 w-5" />
        Back to market
      </Link>

      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-extrabold tracking-tight text-brand-900">Add Listing</h1>
        <span className="pill bg-harvest-100 text-harvest-700">
          {auth.configured ? 'Seller listing' : 'Seller simulation'}
        </span>
      </div>
      <p className="mt-1 text-sm leading-relaxed text-slate-600">
        Sell your grain in one minute. This form uses the same 5 details farmers will send
        on WhatsApp in Phase 3.
      </p>

      {!canSell && (
        <section className="card mt-4 p-5 text-center">
          <span className="text-3xl" aria-hidden="true">
            🧑‍🌾
          </span>
          <h2 className="mt-2 text-lg font-extrabold text-brand-900">
            Switch to a seller account to post grain
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-slate-600">
            You are signed in as a buyer. Open your profile, change your role to{' '}
            <strong>Seller</strong>, then come back here to list your harvest.
          </p>
          <Link to="/profile-setup" className="btn-primary mt-4 w-full xs:w-auto">
            Update my profile
          </Link>
        </section>
      )}

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className={`card mt-4 p-5 ${canSell ? '' : 'hidden'}`}
      >
        {auth.configured ? (
          <div className="mb-4 rounded-xl bg-brand-50 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-brand-700">
              Listing as
            </p>
            <p className="mt-0.5 text-sm font-extrabold text-brand-900">{profileName}</p>
            {auth.user?.email && (
              <p className="truncate text-xs text-slate-500">{auth.user.email}</p>
            )}
          </div>
        ) : (
          <div>
            <label htmlFor="name" className="label">
              Name <span className="font-medium text-slate-500">(Jina / shop)</span>
            </label>
            <input
              id="name"
              type="text"
              value={form.name}
              onChange={update('name')}
              placeholder="e.g. Wanjiku Grain Store"
              autoComplete="name"
              className={`input ${errors.name ? 'border-red-400' : ''}`}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'name-error' : undefined}
            />
            <FieldError id="name-error" message={errors.name} />
          </div>
        )}

        <div className="mt-4">
          <label htmlFor="grain_type" className="label">
            Grain type <span className="font-medium text-slate-500">(Aina ya nafaka)</span>
          </label>
          <select
            id="grain_type"
            value={form.grain_type}
            onChange={update('grain_type')}
            className={`input ${errors.grain_type ? 'border-red-400' : ''}`}
            aria-invalid={Boolean(errors.grain_type)}
            aria-describedby={errors.grain_type ? 'grain_type-error' : undefined}
          >
            <option value="" disabled>
              Choose grain...
            </option>
            {GRAIN_OPTIONS.map((grain) => (
              <option key={grain.value} value={grain.value}>
                {grain.emoji} {grain.label} ({grain.swahili})
              </option>
            ))}
          </select>
          <FieldError id="grain_type-error" message={errors.grain_type} />
        </div>

        <div className="mt-4 grid gap-4 xs:grid-cols-2">
          <div>
            <label htmlFor="quantity_kg" className="label">
              Quantity kg <span className="font-medium text-slate-500">(Kiasi)</span>
            </label>
            <div className="relative">
              <input
                id="quantity_kg"
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                value={form.quantity_kg}
                onChange={update('quantity_kg')}
                placeholder="500"
                className={`input pr-12 ${errors.quantity_kg ? 'border-red-400' : ''}`}
                aria-invalid={Boolean(errors.quantity_kg)}
                aria-describedby={errors.quantity_kg ? 'quantity_kg-error' : undefined}
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-500">
                kg
              </span>
            </div>
            <FieldError id="quantity_kg-error" message={errors.quantity_kg} />
          </div>

          <div>
            <label htmlFor="price_per_kg" className="label">
              Price per kg <span className="font-medium text-slate-500">(Bei)</span>
            </label>
            <div className="relative">
              <input
                id="price_per_kg"
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                value={form.price_per_kg}
                onChange={update('price_per_kg')}
                placeholder="52"
                className={`input pr-12 ${errors.price_per_kg ? 'border-red-400' : ''}`}
                aria-invalid={Boolean(errors.price_per_kg)}
                aria-describedby={errors.price_per_kg ? 'price_per_kg-error' : undefined}
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-500">
                / kg
              </span>
            </div>
            <FieldError id="price_per_kg-error" message={errors.price_per_kg} />
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="location" className="label">
            Location <span className="font-medium text-slate-500">(Eneo)</span>
          </label>
          <select
            id="location"
            value={form.location}
            onChange={update('location')}
            className={`input ${errors.location ? 'border-red-400' : ''}`}
            aria-invalid={Boolean(errors.location)}
            aria-describedby={errors.location ? 'location-error' : undefined}
          >
            <option value="" disabled>
              Choose location...
            </option>
            {LOCATIONS.map((location) => (
              <option key={location} value={location}>
                {location}
              </option>
            ))}
          </select>
          <FieldError id="location-error" message={errors.location} />
        </div>

        {submitError && (
          <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
            {submitError}
          </p>
        )}

        <button type="submit" disabled={submitting} className="btn-primary mt-5 w-full">
          {submitting ? (
            <>
              <span
                className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white"
                aria-hidden="true"
              />
              Adding listing...
            </>
          ) : (
            'Add My Grain'
          )}
        </button>
        <p className="mt-2 text-center text-xs text-slate-500">
          {auth.configured
            ? 'Your listing is saved to Supabase and appears in the market right away.'
            : 'Your listing appears in the market right away. Demo only — saved on this device.'}
        </p>
      </form>

      {/* WhatsApp format preview */}
      <section className="card mt-4 p-5">
        <div className="flex items-center gap-2">
          <span className="pill bg-brand-100 text-brand-800">WhatsApp format</span>
          <h2 className="text-sm font-extrabold text-brand-900">Phase 3 preview</h2>
        </div>
        <div className="mt-3 rounded-2xl rounded-tl-sm bg-[#DCF8C6] p-4 text-sm leading-relaxed text-brand-900 shadow-sm">
          <p className="font-extrabold">*GrainLink Listing*</p>
          <p>Name: {previewName || '—'}</p>
          <p>Grain: {previewGrain || '—'}</p>
          <p>Qty: {previewQty ? `${previewQty} kg` : '—'}</p>
          <p>Price: {previewPrice ? `KES ${previewPrice} per kg` : '—'}</p>
          <p>Location: {form.location || '—'}</p>
        </div>
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-canvas p-3 text-xs leading-relaxed text-slate-600">
          <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
          <p>
            Phase 3 TODO: farmers will send this exact message to the GrainLink WhatsApp
            bot (Africa’s Talking), which will create the listing automatically.
          </p>
        </div>
      </section>
    </div>
  )
}
