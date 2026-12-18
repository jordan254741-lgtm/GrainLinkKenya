import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeftIcon,
  CheckIcon,
  InfoIcon,
  MapPinIcon,
  PhoneIcon,
  ShieldIcon,
} from '../components/Icons.jsx'
import { grainInfo } from '../lib/constants.js'
import { formatKES, formatQty, maskPhone, normaliseKenyanPhone } from '../lib/format.js'
import { calculateOrderTotals } from '../lib/pricing.js'
import { actions, findListing, findProfile, useStore } from '../lib/store.js'

function BreakdownRow({ label, value, tone = 'default', hint }) {
  const valueTone =
    tone === 'highlight'
      ? 'text-brand-900 text-base font-extrabold'
      : tone === 'muted'
        ? 'text-slate-600 font-semibold'
        : 'text-brand-900 font-bold'
  return (
    <div
      className={`flex items-start justify-between gap-3 ${
        tone === 'highlight' ? 'rounded-xl bg-brand-50 px-3 py-2.5' : 'py-1.5'
      }`}
    >
      <div className="min-w-0">
        <p
          className={`text-sm ${
            tone === 'highlight' ? 'font-bold text-brand-800' : 'text-slate-600'
          }`}
        >
          {label}
        </p>
        {hint && <p className="text-xs text-slate-500">{hint}</p>}
      </div>
      <p className={`shrink-0 text-sm ${valueTone}`}>{value}</p>
    </div>
  )
}

export default function OrderFlow() {
  const { listingId } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const state = useStore()

  const listing = findListing(state, listingId)
  const seller = listing ? findProfile(state, listing.seller_id) : null

  const [step, setStep] = useState('review')
  const [order, setOrder] = useState(null)
  const [phone, setPhone] = useState('0712 345 678')
  const [phoneError, setPhoneError] = useState('')
  const [error, setError] = useState('')
  const [paying, setPaying] = useState(false)
  const timerRef = useRef(null)

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    },
    [],
  )

  if (!listing || !seller) {
    return (
      <div className="card mx-auto mt-4 max-w-md p-6 text-center">
        <span className="text-4xl" aria-hidden="true">
          🌾
        </span>
        <h1 className="mt-3 text-xl font-extrabold">Listing not found</h1>
        <p className="mt-1 text-sm text-slate-600">It may have been removed.</p>
        <Link to="/" className="btn-primary mt-5 w-full">
          Back to Market
        </Link>
      </div>
    )
  }

  const grain = grainInfo(listing.grain_type)
  const available = Number(listing.quantity_kg)
  const requested = Math.floor(Number(searchParams.get('qty')))
  const quantity =
    Number.isFinite(requested) && requested > 0
      ? Math.min(requested, available)
      : Math.min(100, available)

  if (step === 'review' && (listing.status !== 'active' || quantity < 1)) {
    return (
      <div className="card mx-auto mt-4 max-w-md p-6 text-center">
        <span className="text-4xl" aria-hidden="true">
          🌾
        </span>
        <h1 className="mt-3 text-xl font-extrabold">This listing is not available</h1>
        <p className="mt-1 text-sm text-slate-600">
          It may be sold out or the quantity was not valid.
        </p>
        <Link to="/" className="btn-primary mt-5 w-full">
          Back to Market
        </Link>
      </div>
    )
  }

  const totals = order
    ? {
        total_kes: order.total_kes,
        deposit_kes: order.deposit_kes,
        commission_kes: order.commission_kes,
        farmer_payout_kes: order.farmer_payout_kes,
      }
    : calculateOrderTotals(quantity, listing.price_per_kg)
  const balanceOnDelivery = totals.total_kes - totals.deposit_kes

  const handleSendStk = () => {
    const normalised = normaliseKenyanPhone(phone)
    if (!normalised) {
      setPhoneError('Enter a valid M-Pesa number, e.g. 0712 345 678.')
      return
    }
    setPhoneError('')
    setError('')
    try {
      const created = actions.createOrder({ listingId: listing.id, quantityKg: quantity })
      setOrder(created)
      setStep('stk')
    } catch (err) {
      setError(err.message || 'Could not create the order. Please try again.')
    }
  }

  const handleSimulatePayment = () => {
    if (!order || paying) return
    setPaying(true)
    setError('')

    // TODO (Phase 2): Replace this timer with a real Daraja Sandbox STK Push
    // request and confirm the order only after the M-Pesa callback succeeds.
    // Phase 1 is intentionally a mock: no network call, no real money moves.
    timerRef.current = setTimeout(() => {
      try {
        const updated = actions.simulateDeposit(order.id)
        setOrder(updated)
        setStep('success')
      } catch (err) {
        setError(err.message || 'Payment simulation failed. Please try again.')
      } finally {
        setPaying(false)
      }
    }, 900)
  }

  const handleCancel = () => {
    if (order) {
      try {
        actions.cancelOrder(order.id)
      } catch {
        // Order already confirmed elsewhere; just leave the page.
      }
    }
    navigate('/orders')
  }

  /* ----------------------------- Review step ----------------------------- */
  if (step === 'review') {
    return (
      <div className="mx-auto max-w-xl">
        <Link
          to={`/listing/${listing.id}`}
          className="mb-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl pr-3 text-sm font-bold text-brand-700 hover:bg-brand-50"
        >
          <ArrowLeftIcon className="h-5 w-5" />
          Back to listing
        </Link>

        <h1 className="text-2xl font-extrabold tracking-tight text-brand-900">
          Confirm Your Order
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Check the details, then pay the 10% deposit via M-Pesa.
        </p>

        {/* Order summary */}
        <section className="card mt-4 p-5">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl ${grain.tile}`}
              aria-hidden="true"
            >
              {grain.emoji}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold leading-tight text-brand-900">
                {grain.label}
              </h2>
              <p className="truncate text-sm text-slate-600">{seller.shop_name}</p>
              <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-slate-500">
                <MapPinIcon className="h-3.5 w-3.5 text-brand-600" />
                {listing.location}
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-canvas px-4 py-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Quantity</p>
              <p className="mt-0.5 font-extrabold text-brand-900">{formatQty(quantity)} kg</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Price</p>
              <p className="mt-0.5 font-extrabold text-brand-900">
                {formatKES(listing.price_per_kg)} / kg
              </p>
            </div>
          </div>
        </section>

        {/* Escrow breakdown */}
        <section className="card mt-4 p-5">
          <div className="flex items-center gap-2">
            <ShieldIcon className="h-5 w-5 text-brand-700" />
            <h2 className="text-base font-extrabold text-brand-900">Payment breakdown</h2>
          </div>

          <div className="mt-3">
            <BreakdownRow
              label={`Total order (${formatQty(quantity)} kg × ${formatKES(listing.price_per_kg)})`}
              value={formatKES(totals.total_kes)}
            />
            <BreakdownRow
              label="Deposit today (10%)"
              hint="Pay now via M-Pesa to confirm"
              value={formatKES(totals.deposit_kes)}
              tone="highlight"
            />
            <BreakdownRow
              label="Balance on delivery (90%)"
              hint="Pay the farmer when grain arrives"
              value={formatKES(balanceOnDelivery)}
            />

            <div className="my-2 border-t border-dashed border-brand-100" />

            <BreakdownRow
              label="GrainLink commission (3%)"
              value={formatKES(totals.commission_kes)}
              tone="muted"
            />
            <BreakdownRow
              label="Farmer payout after delivery (97%)"
              value={formatKES(totals.farmer_payout_kes)}
            />
          </div>

          <p className="mt-3 rounded-xl bg-canvas px-3 py-2 text-xs leading-relaxed text-slate-600">
            Example: a KES 55,000 order has a KES 1,650 commission and pays the farmer
            KES 53,350 after you confirm delivery.
          </p>
        </section>

        {/* M-Pesa phone */}
        <section className="card mt-4 p-5">
          <label htmlFor="mpesa-phone" className="label">
            M-Pesa phone number
          </label>
          <div className="relative">
            <PhoneIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input
              id="mpesa-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value)
                setPhoneError('')
              }}
              placeholder="07XX XXX XXX"
              className={`input pl-11 ${phoneError ? 'border-red-400' : ''}`}
              aria-invalid={Boolean(phoneError)}
              aria-describedby={phoneError ? 'mpesa-phone-error' : 'mpesa-phone-help'}
            />
          </div>
          {phoneError ? (
            <p id="mpesa-phone-error" className="mt-1.5 text-sm font-semibold text-red-600">
              {phoneError}
            </p>
          ) : (
            <p id="mpesa-phone-help" className="mt-1.5 text-xs text-slate-500">
              An M-Pesa STK Push prompt will ask for your PIN. Demo only — no real request.
            </p>
          )}

          {error && (
            <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
              {error}
            </p>
          )}

          <button type="button" onClick={handleSendStk} className="btn-primary mt-4 w-full">
            <PhoneIcon className="h-5 w-5" />
            Continue to M-Pesa
          </button>

          <div className="mt-3 flex items-start gap-2 rounded-xl bg-harvest-50 p-3 text-xs leading-relaxed text-harvest-700">
            <InfoIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              <strong>Mock payment:</strong> no real M-Pesa request is sent and no money
              moves. Real Daraja Sandbox STK Push is a Phase 2 TODO.
            </p>
          </div>
        </section>
      </div>
    )
  }

  /* ------------------------------ STK step ------------------------------- */
  if (step === 'stk' && order) {
    return (
      <div className="mx-auto max-w-md">
        <div className="text-center">
          <span className="pill bg-brand-100 text-brand-800">Step 2 of 3 · Payment</span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-brand-900">
            M-Pesa STK Push
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Check your phone and enter your M-Pesa PIN.
          </p>
        </div>

        {/* Mock phone prompt */}
        <section className="mt-5 rounded-3xl border-4 border-slate-200 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-700 text-sm font-extrabold text-white">
                M
              </span>
              <div className="leading-tight">
                <p className="text-sm font-extrabold text-brand-900">M-PESA</p>
                <p className="text-[11px] font-semibold text-slate-500">Simulated prompt</p>
              </div>
            </div>
            <span className="pill bg-harvest-100 text-harvest-700">DEMO</span>
          </div>

          <div className="mt-4 rounded-2xl bg-brand-50 p-4 text-center">
            <p className="text-sm font-semibold text-brand-800">Pay deposit</p>
            <p className="mt-1 text-3xl font-extrabold tracking-tight text-brand-900">
              {formatKES(order.deposit_kes)}
            </p>
            <p className="mt-1 text-sm font-semibold text-brand-800">to GRAINLINK KE</p>
            <p className="mt-2 inline-block rounded-lg bg-white px-3 py-1 font-mono text-xs font-bold text-brand-800">
              Ref: {order.reference_code}
            </p>
          </div>

          <div className="mt-4 space-y-2 text-sm leading-relaxed text-slate-600">
            <p>
              A prompt would appear on{' '}
              <span className="font-bold text-brand-900">{maskPhone(phone)}</span> asking
              for your M-Pesa PIN.
            </p>
            <div className="flex items-center justify-center gap-2 py-1" aria-hidden="true">
              {[0, 1, 2, 3].map((dot) => (
                <span key={dot} className="h-3 w-3 rounded-full bg-slate-300" />
              ))}
            </div>
            <p className="text-center text-xs text-slate-500">
              10% deposit · Balance on delivery
            </p>
          </div>

          {error && (
            <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={handleSimulatePayment}
            disabled={paying}
            className="btn-primary mt-4 w-full"
          >
            {paying ? (
              <>
                <span
                  className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white"
                  aria-hidden="true"
                />
                Processing payment...
              </>
            ) : (
              <>
                <CheckIcon className="h-5 w-5" />
                Simulate Payment
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleCancel}
            disabled={paying}
            className="btn-secondary mt-2 w-full"
          >
            Cancel Order
          </button>
        </section>

        <div className="mt-4 flex items-start gap-2 rounded-2xl border border-harvest-200 bg-harvest-50 p-3.5 text-xs leading-relaxed text-harvest-700">
          <InfoIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong>Mock screen:</strong> nothing is sent to Safaricom and no money moves.
            This creates order <span className="font-mono font-bold">{order.reference_code}</span>{' '}
            for {formatQty(order.quantity_kg)} kg of {grain.label}. Real Daraja Sandbox STK
            Push is a Phase 2 TODO.
          </p>
        </div>
      </div>
    )
  }

  /* ----------------------------- Success step ---------------------------- */
  if (step === 'success' && order) {
    return (
      <div className="mx-auto max-w-md">
        <section className="card p-6 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-100 text-brand-700">
            <CheckIcon className="h-9 w-9" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-brand-900">
            Deposit received!
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Order <span className="font-mono font-bold text-brand-800">{order.reference_code}</span>{' '}
            is confirmed. {seller.shop_name} is preparing your {grain.label.toLowerCase()}.
          </p>

          <div className="mt-5 rounded-xl bg-canvas p-4 text-left">
            <BreakdownRow
              label={`${formatQty(order.quantity_kg)} kg × ${formatKES(listing.price_per_kg)}`}
              value={formatKES(order.total_kes)}
            />
            <BreakdownRow label="Deposit paid (10%)" value={formatKES(order.deposit_kes)} tone="highlight" />
            <BreakdownRow
              label="GrainLink commission (3%)"
              value={formatKES(order.commission_kes)}
              tone="muted"
            />
            <BreakdownRow
              label="Farmer payout after delivery (97%)"
              value={formatKES(order.farmer_payout_kes)}
            />
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl bg-brand-50 p-3 text-left text-xs leading-relaxed text-brand-800">
            <ShieldIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              When the grain arrives, open <strong>My Orders</strong> and tap{' '}
              <strong>Confirm Delivery</strong> to release the farmer payout and rate the
              seller.
            </p>
          </div>

          <Link to="/orders" className="btn-primary mt-5 w-full">
            View My Orders
          </Link>
          <Link to="/" className="btn-secondary mt-2 w-full">
            Back to Market
          </Link>
          <p className="mt-3 text-xs text-slate-500">Mock payment — no real money moved.</p>
        </section>
      </div>
    )
  }

  return null
}
