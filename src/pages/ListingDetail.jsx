import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeftIcon,
  CheckIcon,
  MapPinIcon,
  MinusIcon,
  PlusIcon,
  ShieldIcon,
  TruckIcon,
} from '../components/Icons.jsx'
import StarRating from '../components/StarRating.jsx'
import PriceVsAverage from '../components/PriceVsAverage.jsx'
import { ErrorCard, LoadingCard } from '../components/AsyncState.jsx'
import { grainInfo, sellerDisplayName } from '../lib/constants.js'
import { formatDate, formatKES, formatQty } from '../lib/format.js'
import { average7DayPrice, calculateOrderTotals } from '../lib/pricing.js'
import { findListing, findProfile, useStore } from '../lib/data.jsx'

const PRESET_QUANTITIES = [50, 100, 250, 500, 1000]

function initialQuantity(available) {
  const firstPreset = PRESET_QUANTITIES.find((value) => value <= available)
  return firstPreset || Math.max(1, Math.floor(available))
}

export default function ListingDetail() {
  const { listingId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const state = useStore()

  const listing = findListing(state, listingId)
  const seller = listing ? findProfile(state, listing.seller_id) : null
  const justAdded = Boolean(location.state?.justAdded)

  const [qtyInput, setQtyInput] = useState(() =>
    listing ? String(initialQuantity(Number(listing.quantity_kg))) : '1',
  )
  const [qtyError, setQtyError] = useState('')

  if (state.loading) {
    return <LoadingCard label="Loading listing..." />
  }

  if (state.error) {
    return (
      <ErrorCard
        message={state.error}
        onRetry={() => state.refresh()}
        title="Could not load this listing"
      />
    )
  }

  if (!listing) {
    return (
      <div className="card mx-auto mt-4 max-w-md p-6 text-center">
        <span className="text-4xl" aria-hidden="true">
          🌾
        </span>
        <h1 className="mt-3 text-xl font-extrabold">Listing not found</h1>
        <p className="mt-1 text-sm text-slate-600">
          This listing may have been removed or sold.
        </p>
        <Link to="/" className="btn-primary mt-5 w-full">
          Back to Market
        </Link>
      </div>
    )
  }

  const grain = grainInfo(listing.grain_type)
  const available = Number(listing.quantity_kg)
  const isSoldOut = listing.status !== 'active' || available <= 0
  const average = average7DayPrice(state.listings, listing.grain_type)

  const parsedQty = Number(qtyInput)
  const qtyValid = Number.isFinite(parsedQty) && parsedQty >= 1 && parsedQty <= available
  const safeQty = qtyValid ? parsedQty : 0
  const totals = calculateOrderTotals(safeQty, listing.price_per_kg)

  const setQuantity = (next) => {
    const clamped = Math.max(1, Math.min(available, Math.floor(Number(next) || 1)))
    setQtyInput(String(clamped))
    setQtyError('')
  }

  const step = available >= 10 ? 10 : 1

  const handleQtyChange = (event) => {
    const raw = event.target.value
    setQtyInput(raw)
    setQtyError('')
  }

  const handleQtyBlur = () => {
    if (qtyInput === '' || !Number.isFinite(Number(qtyInput))) {
      setQuantity(1)
      return
    }
    const value = Number(qtyInput)
    if (value > available) {
      setQuantity(available)
      setQtyError(`Only ${formatQty(available)} kg is available.`)
    } else if (value < 1) {
      setQuantity(1)
    } else {
      setQtyInput(String(Math.floor(value)))
    }
  }

  const handleOrder = () => {
    if (!qtyValid) {
      setQtyError(`Enter a quantity between 1 and ${formatQty(available)} kg.`)
      return
    }
    navigate(`/order/${listing.id}?qty=${Math.floor(safeQty)}`)
  }

  const presetOptions = [...new Set([...PRESET_QUANTITIES, Math.floor(available)])]
    .filter((value) => value >= 1 && value <= available)
    .sort((a, b) => a - b)

  return (
    <div>
      <Link
        to="/"
        className="mb-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl pr-3 text-sm font-bold text-brand-700 hover:bg-brand-50"
      >
        <ArrowLeftIcon className="h-5 w-5" />
        Back to market
      </Link>

      {justAdded && (
        <div className="mb-4 flex items-start gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-4 text-sm font-semibold text-brand-800">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-700 text-white">
            <CheckIcon className="h-4 w-4" />
          </span>
          <p>
            Listing posted! Your grain is now visible to buyers in the market.
            <span className="block text-xs font-medium text-brand-700">
              New sellers start with no ratings yet — ratings appear after delivered orders.
            </span>
          </p>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-[1.1fr_0.9fr] md:items-start">
        <div className="space-y-4">
          {/* Listing summary */}
          <section className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-3xl ${grain.tile}`}
                  aria-hidden="true"
                >
                  {grain.emoji}
                </div>
                <div>
                  <h1 className="text-2xl font-extrabold leading-tight text-brand-900">
                    {grain.label}
                  </h1>
                  <p className="mt-0.5 text-sm font-medium text-slate-500">{grain.swahili}</p>
                </div>
              </div>
              <span
                className={`pill shrink-0 ${
                  isSoldOut ? 'bg-slate-200 text-slate-600' : 'bg-brand-50 text-brand-700'
                }`}
              >
                {isSoldOut ? 'Sold out' : `${formatQty(available)} kg available`}
              </span>
            </div>

            <div className="mt-5">
              <p className="flex items-baseline gap-1.5">
                <span className="text-[32px] font-extrabold leading-none tracking-tight text-brand-900">
                  {formatKES(listing.price_per_kg)}
                </span>
                <span className="text-base font-semibold text-slate-500">/ kg</span>
              </p>
              <PriceVsAverage
                pricePerKg={listing.price_per_kg}
                average={average}
                className="mt-3"
              />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-canvas p-3">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Location</p>
                <p className="mt-1 flex items-center gap-1 text-sm font-bold text-brand-900">
                  <MapPinIcon className="h-4 w-4 text-brand-600" />
                  {listing.location}
                </p>
              </div>
              <div className="rounded-xl bg-canvas p-3">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Listed on</p>
                <p className="mt-1 text-sm font-bold text-brand-900">
                  {formatDate(listing.created_at)}
                </p>
              </div>
              <div className="rounded-xl bg-canvas p-3">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Available</p>
                <p className="mt-1 text-sm font-bold text-brand-900">
                  {formatQty(available)} kg
                </p>
              </div>
              <div className="rounded-xl bg-canvas p-3">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  7-day avg
                </p>
                <p className="mt-1 text-sm font-bold text-brand-900">
                  {average != null ? `${formatKES(average)}/kg` : '—'}
                </p>
              </div>
            </div>
          </section>

          {/* Seller */}
          <section className="card p-5">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Seller rating
            </h2>
            <div className="mt-3 flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-100 text-base font-extrabold text-brand-800">
                  {sellerDisplayName(seller).slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-base font-extrabold text-brand-900">
                    {sellerDisplayName(seller)}
                  </p>
                  <p className="text-sm text-slate-500">{seller?.location || listing.location}</p>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <StarRating
                  value={seller?.rating_avg || 0}
                  count={seller?.rating_count ?? 0}
                  size="md"
                />
                <p className="mt-1 text-xs text-slate-500">from buyers</p>
              </div>
            </div>

            <div className="mt-4 space-y-2 rounded-xl bg-brand-50 p-3.5 text-sm text-brand-900">
              <p className="flex items-center gap-2">
                <TruckIcon className="h-4 w-4 shrink-0 text-brand-700" />
                Delivery to Nyeri / Karatina discussed after order
              </p>
              <p className="flex items-center gap-2">
                <ShieldIcon className="h-4 w-4 shrink-0 text-brand-700" />
                10% deposit via M-Pesa protects both buyer and farmer
              </p>
            </div>
          </section>
        </div>

        {/* Order panel */}
        <section className="card p-5 md:sticky md:top-20">
          <h2 className="text-lg font-extrabold text-brand-900">Order this grain</h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Choose how many kilos you need.
          </p>

          {isSoldOut ? (
            <div className="mt-4 rounded-xl bg-slate-100 p-4 text-center">
              <p className="font-bold text-slate-700">This listing is sold out</p>
              <p className="mt-1 text-sm text-slate-500">
                Check the market for more {grain.label.toLowerCase()}.
              </p>
            </div>
          ) : (
            <>
              <div className="mt-4">
                <label htmlFor="quantity" className="label">
                  Quantity (kg)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQuantity(safeQty - step)}
                    disabled={safeQty <= 1}
                    aria-label={`Decrease quantity by ${step} kg`}
                    className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-xl border-2 border-brand-100 bg-white text-brand-800 transition active:scale-95 disabled:opacity-40"
                  >
                    <MinusIcon className="h-5 w-5" />
                  </button>
                  <input
                    id="quantity"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max={available}
                    value={qtyInput}
                    onChange={handleQtyChange}
                    onBlur={handleQtyBlur}
                    className={`input text-center text-lg font-extrabold ${
                      qtyError ? 'border-red-400' : ''
                    }`}
                    aria-invalid={Boolean(qtyError)}
                  />
                  <button
                    type="button"
                    onClick={() => setQuantity(safeQty + step)}
                    disabled={safeQty >= available}
                    aria-label={`Increase quantity by ${step} kg`}
                    className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-xl border-2 border-brand-100 bg-white text-brand-800 transition active:scale-95 disabled:opacity-40"
                  >
                    <PlusIcon className="h-5 w-5" />
                  </button>
                </div>
                {qtyError ? (
                  <p className="mt-1.5 text-sm font-semibold text-red-600">{qtyError}</p>
                ) : (
                  <p className="mt-1.5 text-xs text-slate-500">
                    Max {formatQty(available)} kg available
                  </p>
                )}

                <div className="mt-3 flex flex-wrap gap-2">
                  {presetOptions.map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setQuantity(value)}
                      aria-pressed={safeQty === value}
                      className={`chip ${safeQty === value ? 'chip-active' : ''}`}
                    >
                      {formatQty(value)} kg
                    </button>
                  ))}
                </div>
              </div>

              {/* Live escrow preview */}
              <div className="mt-5 rounded-xl bg-canvas p-4">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-slate-600">
                    Total ({formatQty(safeQty)} kg × {formatKES(listing.price_per_kg)})
                  </span>
                  <span className="font-extrabold text-brand-900">{formatKES(totals.total_kes)}</span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-brand-100 px-3 py-2">
                  <span className="text-sm font-bold text-brand-800">Deposit today (10%)</span>
                  <span className="text-base font-extrabold text-brand-900">
                    {formatKES(totals.deposit_kes)}
                  </span>
                </div>
                <div className="mt-2 space-y-1.5 text-xs text-slate-600">
                  <div className="flex justify-between gap-2">
                    <span>GrainLink fee (3%)</span>
                    <span className="font-semibold">{formatKES(totals.commission_kes)}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>Farmer payout (97%)</span>
                    <span className="font-semibold">{formatKES(totals.farmer_payout_kes)}</span>
                  </div>
                </div>
              </div>

              <button type="button" onClick={handleOrder} className="btn-primary mt-4 w-full">
                Order Now · Pay {formatKES(totals.deposit_kes)} Deposit
              </button>
              <p className="mt-2 text-center text-xs text-slate-500">
                Pay 10% now via M-Pesa. Balance on delivery.
              </p>
            </>
          )}

          <div className="mt-4 flex items-start gap-2 border-t border-brand-50 pt-4 text-xs leading-relaxed text-slate-600">
            <ShieldIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
            <p>
              Your deposit confirms the order. The farmer is paid 97% after you confirm
              delivery. GrainLink keeps a 3% fee.
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
