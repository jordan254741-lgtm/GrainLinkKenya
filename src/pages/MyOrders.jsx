import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckIcon,
  MapPinIcon,
  PhoneIcon,
  ReceiptIcon,
  RefreshIcon,
  ShieldIcon,
  StarIcon,
} from '../components/Icons.jsx'
import StarRating from '../components/StarRating.jsx'
import { ORDER_STATUS, grainInfo, sellerDisplayName } from '../lib/constants.js'
import { formatDate, formatKES, formatQty } from '../lib/format.js'
import { ErrorCard, LoadingCard } from '../components/AsyncState.jsx'
import { useAuth } from '../lib/auth.jsx'
import { findListing, findProfile, useActions, useStore } from '../lib/data.jsx'

function EscrowRows({ order }) {
  return (
    <div className="rounded-xl bg-canvas p-3.5">
      <p className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-500">
        Escrow breakdown
      </p>
      <div className="space-y-1.5 text-sm">
        <div className="flex justify-between gap-3">
          <span className="text-slate-600">Total order</span>
          <span className="font-bold text-brand-900">{formatKES(order.total_kes)}</span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="text-slate-600">Deposit paid now (10%)</span>
          <span className="font-bold text-brand-900">{formatKES(order.deposit_kes)}</span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="text-slate-600">GrainLink fee (3%)</span>
          <span className="font-semibold text-slate-700">{formatKES(order.commission_kes)}</span>
        </div>
        <div className="flex justify-between gap-3 border-t border-dashed border-brand-200 pt-1.5">
          <span className="font-bold text-brand-800">Farmer payout (97%)</span>
          <span className="font-extrabold text-brand-800">
            {formatKES(order.farmer_payout_kes)}
          </span>
        </div>
      </div>
    </div>
  )
}

function RatingPrompt({ order, sellerName }) {
  const actions = useActions()
  const [hovered, setHovered] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const rate = async (stars) => {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await actions.rateOrder(order.id, stars)
    } catch (err) {
      setError(err?.message || 'Could not save your rating.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-xl border border-harvest-200 bg-harvest-50 p-4 text-center">
      <p className="text-sm font-extrabold text-brand-900">How was this farmer?</p>
      <p className="mt-0.5 text-xs text-slate-600">
        Tap a star to rate {sellerName}. Your rating helps other buyers.
      </p>
      <div className="mt-3 flex items-center justify-center gap-1" role="group" aria-label="Rate seller from 1 to 5 stars">
        {[1, 2, 3, 4, 5].map((star) => {
          const active = star <= hovered
          return (
            <button
              key={star}
              type="button"
              disabled={busy}
              onMouseEnter={() => setHovered(star)}
              onMouseLeave={() => setHovered(0)}
              onFocus={() => setHovered(star)}
              onBlur={() => setHovered(0)}
              onClick={() => rate(star)}
              aria-label={`${star} star${star > 1 ? 's' : ''}`}
              className="flex h-12 w-12 items-center justify-center rounded-xl transition hover:scale-110 active:scale-95 disabled:opacity-50"
            >
              <StarIcon
                className={`h-9 w-9 ${active ? 'text-harvest-500' : 'text-slate-300'}`}
                filled
              />
            </button>
          )
        })}
      </div>
      {error && <p className="mt-2 text-sm font-semibold text-red-600">{error}</p>}
    </div>
  )
}

function OrderCard({ order, listing, seller, rating }) {
  const actions = useActions()
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')

  if (!listing || !seller) return null

  const grain = grainInfo(listing.grain_type)
  const statusMeta = ORDER_STATUS[order.status] || ORDER_STATUS.pending_deposit

  const run = async (key, fn) => {
    if (busy) return
    setBusy(key)
    setError('')
    try {
      await fn()
    } catch (err) {
      setError(err?.message || 'Something went wrong. Please try again.')
    } finally {
      setBusy('')
    }
  }

  const handleConfirmDelivery = () => {
    const ok = window.confirm(
      `Confirm you have received ${formatQty(order.quantity_kg)} kg of ${grain.label} from ${sellerDisplayName(seller)}?`,
    )
    if (!ok) return
    run('deliver', () => actions.confirmDelivery(order.id))
  }

  return (
    <article className={`card overflow-hidden ${order.status === 'cancelled' ? 'opacity-80' : ''}`}>
      <div className="p-4 sm:p-5">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-mono text-sm font-extrabold tracking-wide text-brand-800">
              {order.reference_code}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Ordered {formatDate(order.created_at)}
            </p>
          </div>
          <span className={`pill ${statusMeta.pill}`}>{statusMeta.label}</span>
        </div>

        {/* Item */}
        <div className="mt-4 flex items-start gap-3">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl ${grain.tile}`}
            aria-hidden="true"
          >
            {grain.emoji}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-extrabold leading-tight text-brand-900">
              {grain.label}
            </h3>
            <p className="text-sm text-slate-600">
              {formatQty(order.quantity_kg)} kg × {formatKES(listing.price_per_kg)}/kg
            </p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-slate-500">
              <span className="font-bold text-brand-800">{sellerDisplayName(seller)}</span>
              <span className="inline-flex items-center gap-0.5">
                <MapPinIcon className="h-3.5 w-3.5 text-brand-600" />
                {listing.location}
              </span>
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Total</p>
            <p className="text-base font-extrabold text-brand-900">
              {formatKES(order.total_kes)}
            </p>
          </div>
        </div>

        <div className="mt-4">
          <EscrowRows order={order} />
        </div>

        {/* Status-specific body */}
        {order.status === 'pending_deposit' && (
          <div className="mt-4">
            <p className="text-sm text-slate-600">
              This order is waiting for your{' '}
              <strong className="text-brand-900">{formatKES(order.deposit_kes)}</strong>{' '}
              deposit. Complete the mock payment to confirm it.
            </p>
            <div className="mt-3 grid gap-2 xs:grid-cols-2">
              <button
                type="button"
                onClick={() => run('pay', () => actions.simulateDeposit(order.id))}
                disabled={Boolean(busy)}
                className="btn-primary w-full"
              >
                {busy === 'pay' ? (
                  'Processing...'
                ) : (
                  <>
                    <PhoneIcon className="h-5 w-5" />
                    Simulate Payment
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => run('cancel', () => actions.cancelOrder(order.id))}
                disabled={Boolean(busy)}
                className="btn-secondary w-full"
              >
                Cancel Order
              </button>
            </div>
          </div>
        )}

        {order.status === 'confirmed' && (
          <div className="mt-4">
            <div className="flex items-start gap-2 rounded-xl bg-blue-50 p-3 text-xs leading-relaxed text-blue-900">
              <ShieldIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                Deposit paid. The farmer is preparing your grain. Confirm delivery only
                after you receive it — this releases the farmer payout.
              </p>
            </div>
            <button
              type="button"
              onClick={handleConfirmDelivery}
              disabled={Boolean(busy)}
              className="btn-primary mt-3 w-full"
            >
              <CheckIcon className="h-5 w-5" />
              {busy === 'deliver' ? 'Confirming...' : 'Confirm Delivery'}
            </button>
          </div>
        )}

        {order.status === 'delivered' && (
          <div className="mt-4 space-y-3">
            <div className="flex items-start gap-2 rounded-xl bg-brand-50 p-3.5 text-sm text-brand-900">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-700 text-white">
                <CheckIcon className="h-4 w-4" />
              </span>
              <p className="text-xs leading-relaxed sm:text-sm">
                <strong>Delivered!</strong> {formatKES(order.farmer_payout_kes)} payout
                released to {sellerDisplayName(seller)}.
              </p>
            </div>

            {rating ? (
              <div className="rounded-xl border border-brand-100 bg-white p-4 text-center">
                <div className="flex justify-center">
                  <StarRating value={rating.stars} size="lg" />
                </div>
                <p className="mt-2 text-sm font-bold text-brand-900">
                  You rated {sellerDisplayName(seller)} {rating.stars} star{rating.stars > 1 ? 's' : ''}.
                  Asante!
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  This rating now shows on their listings.
                </p>
              </div>
            ) : (
              <RatingPrompt order={order} sellerName={sellerDisplayName(seller)} />
            )}
          </div>
        )}

        {order.status === 'cancelled' && (
          <p className="mt-4 rounded-xl bg-slate-100 p-3 text-sm text-slate-600">
            This order was cancelled. No deposit was taken.
          </p>
        )}

        {error && (
          <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
            {error}
          </p>
        )}
      </div>
    </article>
  )
}

export default function MyOrders() {
  const state = useStore()
  const auth = useAuth()
  const actions = useActions()
  const currentUserId = auth.user?.id || null

  const orders = [...state.orders].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  )

  const handleReset = async () => {
    const ok = window.confirm(
      'Reset all demo data? This clears orders, new listings and ratings, and restores the 8 sample listings.',
    )
    if (!ok) return
    try {
      await actions.resetDemo()
    } catch (err) {
      window.alert(err?.message || 'Could not reset the demo data.')
    }
  }

  if (state.loading) {
    return <LoadingCard label="Loading your orders..." />
  }

  if (state.error) {
    return (
      <ErrorCard
        message={state.error}
        onRetry={() => state.refresh()}
        title="Could not load your orders"
      />
    )
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-brand-900">My Orders</h1>
          <p className="mt-1 text-sm text-slate-600">
            Deposits, delivery confirmation and payouts.
          </p>
        </div>
        {orders.length > 0 && (
          <span className="pill shrink-0 bg-brand-100 text-brand-800">
            {orders.length} order{orders.length > 1 ? 's' : ''}
          </span>
        )}
      </div>

      {orders.length === 0 ? (
        <div className="card mt-5 flex flex-col items-center px-5 py-10 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <ReceiptIcon className="h-8 w-8" />
          </span>
          <h2 className="mt-3 text-lg font-extrabold text-brand-900">No orders yet</h2>
          <p className="mt-1 max-w-xs text-sm text-slate-600">
            When you order grain, your deposit, delivery confirmation and payout breakdown
            will appear here.
          </p>
          <Link to="/" className="btn-primary mt-5 w-full xs:w-auto">
            Browse grain
          </Link>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {orders.map((order) => {
            const listing = findListing(state, order.listing_id)
            const seller = listing ? findProfile(state, listing.seller_id) : null
            const rating =
              state.ratings.find(
                (item) => item.order_id === order.id && item.rater_id === currentUserId,
              ) || null
            return (
              <OrderCard
                key={order.id}
                order={order}
                listing={listing}
                seller={seller}
                rating={rating}
              />
            )
          })}
        </div>
      )}

      {auth.configured ? (
        <div className="mt-6 text-center">
          <p className="text-xs leading-relaxed text-slate-500">
            Orders are saved to your Supabase account. Payments are still simulated — no
            real money moves.
          </p>
        </div>
      ) : (
        <div className="mt-6 text-center">
          <button type="button" onClick={handleReset} className="btn-ghost mx-auto">
            <RefreshIcon className="h-4 w-4" />
            Reset demo data
          </button>
          <p className="mt-1 text-xs text-slate-500">
            Demo data is saved only on this device. No real money moves.
          </p>
        </div>
      )}
    </div>
  )
}
