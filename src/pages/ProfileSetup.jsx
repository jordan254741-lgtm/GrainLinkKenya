import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { CheckIcon, MapPinIcon, ShieldIcon } from '../components/Icons.jsx'
import { isProfileComplete, useAuth } from '../lib/auth.jsx'
import { PROFILE_LOCATIONS } from '../lib/constants.js'
import { normaliseKenyanPhone } from '../lib/format.js'

const ROLE_OPTIONS = [
  {
    value: 'buyer',
    label: 'Buyer',
    hint: 'Shop owner buying grain to resell',
  },
  {
    value: 'seller',
    label: 'Seller',
    hint: 'Farmer or cooperative selling grain',
  },
]

export default function ProfileSetup() {
  const auth = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const next = (() => {
    const raw = searchParams.get('next') || '/'
    return raw.startsWith('/') && !raw.startsWith('//') ? raw : '/'
  })()

  const existing = auth.profile || {}
  const wasComplete = isProfileComplete(existing)

  const [form, setForm] = useState({
    full_name: existing.full_name || '',
    phone: existing.phone || '',
    role: existing.role === 'seller' ? 'seller' : 'buyer',
    shop_name: existing.shop_name || '',
    location: existing.location || '',
  })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [saved, setSaved] = useState(false)

  const update = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }))
    setErrors((prev) => ({ ...prev, [field]: '' }))
    setSubmitError('')
    setSaved(false)
  }

  const setRole = (role) => {
    setForm((prev) => ({ ...prev, role }))
    setErrors((prev) => ({ ...prev, role: '', shop_name: '' }))
    setSubmitError('')
    setSaved(false)
  }

  const validate = () => {
    const nextErrors = {}
    if (!form.full_name.trim()) nextErrors.full_name = 'Enter your full name.'
    if (!normaliseKenyanPhone(form.phone)) {
      nextErrors.phone = 'Enter a valid Kenyan number, e.g. 0712 345 678.'
    }
    if (!['buyer', 'seller'].includes(form.role)) nextErrors.role = 'Choose buyer or seller.'
    if (form.role === 'buyer' && !form.shop_name.trim()) {
      nextErrors.shop_name = 'Enter your shop or business name.'
    }
    if (!PROFILE_LOCATIONS.includes(form.location)) {
      nextErrors.location = 'Choose your location.'
    }
    return nextErrors
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setBusy(true)
    setSubmitError('')
    try {
      await auth.saveProfile({
        full_name: form.full_name.trim(),
        phone: form.phone,
        role: form.role,
        shop_name: form.role === 'buyer' ? form.shop_name.trim() : form.shop_name.trim(),
        location: form.location,
      })
      if (!wasComplete) {
        navigate(next, { replace: true })
      } else {
        setSaved(true)
      }
    } catch (err) {
      setSubmitError(err?.message || 'Could not save your profile. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const handleSignOut = async () => {
    if (busy) return
    setBusy(true)
    try {
      await auth.signOut()
      navigate('/', { replace: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-extrabold tracking-tight text-brand-900">
          {wasComplete ? 'Your profile' : 'Complete your profile'}
        </h1>
        {!wasComplete && (
          <span className="pill bg-harvest-100 text-harvest-700">One more step</span>
        )}
      </div>
      <p className="mt-1 text-sm leading-relaxed text-slate-600">
        {wasComplete
          ? 'Update your details or switch between buyer and seller.'
          : 'Before you order or post grain, tell us who you are. This keeps orders and payouts clear for both sides.'}
      </p>

      {auth.profileError && (
        <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
          Could not load your profile: {auth.profileError}
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate className="card mt-4 p-5">
        {auth.user?.email && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-canvas px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                Signed in as
              </p>
              <p className="truncate text-sm font-bold text-brand-900">{auth.user.email}</p>
            </div>
            <span className="pill shrink-0 bg-brand-100 text-brand-800">Email verified</span>
          </div>
        )}

        <div>
          <label htmlFor="full_name" className="label">
            Full name
          </label>
          <input
            id="full_name"
            type="text"
            autoComplete="name"
            value={form.full_name}
            onChange={update('full_name')}
            placeholder="e.g. Grace Wanjiku"
            className={`input ${errors.full_name ? 'border-red-400' : ''}`}
            aria-invalid={Boolean(errors.full_name)}
            aria-describedby={errors.full_name ? 'full_name-error' : undefined}
          />
          {errors.full_name && (
            <p id="full_name-error" className="mt-1.5 text-sm font-semibold text-red-600">
              {errors.full_name}
            </p>
          )}
        </div>

        <div className="mt-4">
          <label htmlFor="phone" className="label">
            M-Pesa phone number
          </label>
          <input
            id="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={form.phone}
            onChange={update('phone')}
            placeholder="0712 345 678"
            className={`input ${errors.phone ? 'border-red-400' : ''}`}
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? 'phone-error' : 'phone-help'}
          />
          {errors.phone ? (
            <p id="phone-error" className="mt-1.5 text-sm font-semibold text-red-600">
              {errors.phone}
            </p>
          ) : (
            <p id="phone-help" className="mt-1.5 text-xs text-slate-500">
              Use your Safaricom M-Pesa line. We will use it for Daraja STK Push in Phase 3.
            </p>
          )}
        </div>

        <fieldset className="mt-4">
          <legend className="label">I am a...</legend>
          <div className="grid gap-2 xs:grid-cols-2">
            {ROLE_OPTIONS.map((role) => {
              const active = form.role === role.value
              return (
                <button
                  key={role.value}
                  type="button"
                  onClick={() => setRole(role.value)}
                  aria-pressed={active}
                  className={`min-h-[72px] rounded-xl border-2 p-3 text-left transition active:scale-[0.98] ${
                    active
                      ? 'border-brand-700 bg-brand-50'
                      : 'border-brand-100 bg-white hover:border-brand-300'
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-brand-900">{role.label}</span>
                    {active && (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-700 text-white">
                        <CheckIcon className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
                    {role.hint}
                  </span>
                </button>
              )
            })}
          </div>
          {errors.role && (
            <p className="mt-1.5 text-sm font-semibold text-red-600">{errors.role}</p>
          )}
        </fieldset>

        {form.role === 'buyer' && (
          <div className="mt-4">
            <label htmlFor="shop_name" className="label">
              Shop / business name
            </label>
            <input
              id="shop_name"
              type="text"
              autoComplete="organization"
              value={form.shop_name}
              onChange={update('shop_name')}
              placeholder="e.g. Wanjiku Corner Shop"
              className={`input ${errors.shop_name ? 'border-red-400' : ''}`}
              aria-invalid={Boolean(errors.shop_name)}
              aria-describedby={errors.shop_name ? 'shop_name-error' : undefined}
            />
            {errors.shop_name && (
              <p id="shop_name-error" className="mt-1.5 text-sm font-semibold text-red-600">
                {errors.shop_name}
              </p>
            )}
          </div>
        )}

        <div className="mt-4">
          <label htmlFor="location" className="label">
            Location
          </label>
          <div className="relative">
            <MapPinIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <select
              id="location"
              value={form.location}
              onChange={update('location')}
              className={`input pl-11 ${errors.location ? 'border-red-400' : ''}`}
              aria-invalid={Boolean(errors.location)}
              aria-describedby={errors.location ? 'location-error' : undefined}
            >
              <option value="" disabled>
                Choose your town / region...
              </option>
              {PROFILE_LOCATIONS.map((location) => (
                <option key={location} value={location}>
                  {location}
                </option>
              ))}
            </select>
          </div>
          {errors.location && (
            <p id="location-error" className="mt-1.5 text-sm font-semibold text-red-600">
              {errors.location}
            </p>
          )}
        </div>

        {submitError && (
          <p className="mt-4 rounded-xl bg-red-50 px-3 py-2.5 text-sm font-semibold leading-relaxed text-red-700">
            {submitError}
          </p>
        )}

        {saved && (
          <p className="mt-4 flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2.5 text-sm font-semibold text-brand-800">
            <CheckIcon className="h-4 w-4 shrink-0" />
            Profile saved.
          </p>
        )}

        <button type="submit" disabled={busy} className="btn-primary mt-5 w-full">
          {busy ? (
            <>
              <span
                className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white"
                aria-hidden="true"
              />
              Saving...
            </>
          ) : wasComplete ? (
            'Save changes'
          ) : (
            'Continue to GrainLink'
          )}
        </button>

        {wasComplete && (
          <button
            type="button"
            onClick={handleSignOut}
            disabled={busy}
            className="btn-secondary mt-2 w-full"
          >
            Sign out
          </button>
        )}
      </form>

      {form.role === 'seller' && (
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-brand-50 p-3 text-xs leading-relaxed text-brand-800">
          <ShieldIcon className="mt-0.5 h-4 w-4 shrink-0" />
          Seller accounts can post listings from <strong>Add Listing</strong> and receive
          payouts after buyers confirm delivery.
        </p>
      )}

      {wasComplete && auth.configured && (
        <p className="mt-4 text-center text-sm text-slate-600">
          <Link to="/" className="font-bold text-brand-700 underline-offset-2 hover:underline">
            Back to marketplace
          </Link>
        </p>
      )}
    </div>
  )
}
