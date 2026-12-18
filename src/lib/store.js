import { useSyncExternalStore } from 'react'
import { createSeedData, DATA_VERSION, DEMO_BUYER_ID } from './mockData.js'
import { calculateOrderTotals } from './pricing.js'
import { GRAIN_BY_VALUE, LOCATIONS } from './constants.js'

/**
 * Phase 1 data layer — MOCK MODE.
 *
 * State lives in localStorage so the demo survives page reloads without a
 * backend. Every function here maps 1:1 to a Supabase table/query so Phase 2
 * can swap the implementation without touching the pages:
 *   profiles  -> supabase.from('profiles')
 *   listings  -> supabase.from('listings')
 *   orders    -> supabase.from('orders')
 *   ratings   -> supabase.from('ratings')
 *
 * TODO (Phase 2): replace these actions with Supabase queries + Auth.
 */

const STORAGE_KEY = 'grainlink-ke-mock-v1'

const REFERENCE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function randomId(prefix) {
  const random =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10)
  return `${prefix}-${random}`
}

function generateReferenceCode(existingOrders) {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    let suffix = ''
    for (let i = 0; i < 6; i += 1) {
      suffix += REFERENCE_ALPHABET[Math.floor(Math.random() * REFERENCE_ALPHABET.length)]
    }
    const code = `GL-${suffix}`
    if (!existingOrders.some((order) => order.reference_code === code)) {
      return code
    }
  }
  throw new Error('Could not generate a unique order code. Please try again.')
}

function isValidState(value) {
  return (
    value &&
    value.version === DATA_VERSION &&
    Array.isArray(value.profiles) &&
    Array.isArray(value.listings) &&
    Array.isArray(value.orders) &&
    Array.isArray(value.ratings)
  )
}

function persist(nextState) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState))
    }
  } catch {
    // Storage can be full or blocked (private mode); the demo still works in memory.
  }
}

function loadState() {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (isValidState(parsed)) return parsed
      }
    }
  } catch {
    // Fall through to a fresh seed.
  }
  const seeded = createSeedData()
  persist(seeded)
  return seeded
}

let state = loadState()
const listeners = new Set()

function setState(nextState) {
  state = nextState
  persist(state)
  listeners.forEach((listener) => listener())
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getState() {
  return state
}

export function useStore() {
  return useSyncExternalStore(subscribe, getState, getState)
}

/* ------------------------------------------------------------------ */
/* Selectors                                                           */
/* ------------------------------------------------------------------ */

export function findProfile(currentState, id) {
  return currentState.profiles.find((profile) => profile.id === id) || null
}

export function findListing(currentState, id) {
  return currentState.listings.find((listing) => listing.id === id) || null
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

function addListing(input) {
  const name = String(input.name || '').trim()
  const grainType = String(input.grain_type || '')
  const location = String(input.location || '')
  const quantityKg = Number(input.quantity_kg)
  const pricePerKg = Number(input.price_per_kg)

  if (!name) throw new Error('Please enter your name or shop name.')
  if (!GRAIN_BY_VALUE[grainType]) throw new Error('Please choose a grain type.')
  if (!LOCATIONS.includes(location)) throw new Error('Please choose a location.')
  if (!Number.isFinite(quantityKg) || quantityKg <= 0) {
    throw new Error('Quantity must be more than 0 kg.')
  }
  if (!Number.isFinite(pricePerKg) || pricePerKg <= 0) {
    throw new Error('Price must be more than KES 0 per kg.')
  }

  const now = new Date().toISOString()
  const sellerId = randomId('seller')
  const listingId = randomId('listing')

  // A listing from the seller simulation creates a lightweight seller profile,
  // mirroring how the WhatsApp bot will onboard farmers in Phase 2.
  const sellerProfile = {
    id: sellerId,
    phone: '',
    role: 'seller',
    shop_name: name,
    location,
    rating_avg: 0,
    rating_count: 0,
  }

  const listing = {
    id: listingId,
    seller_id: sellerId,
    grain_type: grainType,
    quantity_kg: quantityKg,
    price_per_kg: pricePerKg,
    location,
    status: 'active',
    created_at: now,
  }

  setState({
    ...state,
    profiles: [...state.profiles, sellerProfile],
    listings: [listing, ...state.listings],
  })

  return listing
}

function createOrder({ listingId, quantityKg }) {
  const listing = findListing(state, listingId)
  if (!listing) throw new Error('This listing no longer exists.')
  if (listing.status !== 'active') throw new Error('This listing is already sold out.')

  const qty = Number(quantityKg)
  if (!Number.isFinite(qty) || qty <= 0) {
    throw new Error('Please choose a quantity greater than 0 kg.')
  }
  if (qty > Number(listing.quantity_kg)) {
    throw new Error(`Only ${listing.quantity_kg} kg is available.`)
  }

  const totals = calculateOrderTotals(qty, listing.price_per_kg)
  const order = {
    id: randomId('order'),
    listing_id: listing.id,
    buyer_id: DEMO_BUYER_ID,
    quantity_kg: qty,
    total_kes: totals.total_kes,
    deposit_kes: totals.deposit_kes,
    commission_kes: totals.commission_kes,
    farmer_payout_kes: totals.farmer_payout_kes,
    status: 'pending_deposit',
    reference_code: generateReferenceCode(state.orders),
    created_at: new Date().toISOString(),
  }

  setState({ ...state, orders: [order, ...state.orders] })
  return order
}

/**
 * Simulates a successful M-Pesa deposit (mock STK Push confirmation).
 * - order moves pending_deposit -> confirmed
 * - listing stock is reduced; listing becomes 'sold' when stock hits 0
 */
function simulateDeposit(orderId) {
  const order = state.orders.find((item) => item.id === orderId)
  if (!order) throw new Error('Order not found.')
  if (order.status !== 'pending_deposit') {
    throw new Error('This order is not waiting for a deposit.')
  }

  const listing = findListing(state, order.listing_id)
  if (!listing) throw new Error('The listing for this order no longer exists.')

  const remaining = Number(listing.quantity_kg) - Number(order.quantity_kg)
  if (remaining < 0) throw new Error('Not enough stock left for this order.')

  const nextOrders = state.orders.map((item) =>
    item.id === orderId ? { ...item, status: 'confirmed' } : item,
  )
  const nextListings = state.listings.map((item) =>
    item.id === listing.id
      ? {
          ...item,
          quantity_kg: remaining,
          status: remaining <= 0 ? 'sold' : 'active',
        }
      : item,
  )

  setState({ ...state, orders: nextOrders, listings: nextListings })
  return nextOrders.find((item) => item.id === orderId)
}

function cancelOrder(orderId) {
  const order = state.orders.find((item) => item.id === orderId)
  if (!order) throw new Error('Order not found.')
  if (order.status !== 'pending_deposit') {
    throw new Error('Only orders waiting for a deposit can be cancelled here.')
  }
  setState({
    ...state,
    orders: state.orders.map((item) =>
      item.id === orderId ? { ...item, status: 'cancelled' } : item,
    ),
  })
}

/**
 * Buyer confirms delivery -> order becomes 'delivered' and the farmer payout
 * (97%) is released in the escrow model.
 */
function confirmDelivery(orderId) {
  const order = state.orders.find((item) => item.id === orderId)
  if (!order) throw new Error('Order not found.')
  if (order.status !== 'confirmed') {
    throw new Error('Only confirmed orders can be marked as delivered.')
  }
  setState({
    ...state,
    orders: state.orders.map((item) =>
      item.id === orderId ? { ...item, status: 'delivered' } : item,
    ),
  })
}

/**
 * Buyer rates the seller 1-5 stars after a delivered order. New ratings update
 * the seller's average, which is shown on every listing they post.
 */
function rateOrder(orderId, stars) {
  const order = state.orders.find((item) => item.id === orderId)
  if (!order) throw new Error('Order not found.')
  if (order.status !== 'delivered') {
    throw new Error('You can rate a seller after delivery is confirmed.')
  }
  const starValue = Math.round(Number(stars))
  if (!Number.isFinite(starValue) || starValue < 1 || starValue > 5) {
    throw new Error('Please choose between 1 and 5 stars.')
  }
  if (state.ratings.some((rating) => rating.order_id === orderId && rating.rater_id === DEMO_BUYER_ID)) {
    throw new Error('You already rated this order.')
  }

  const listing = findListing(state, order.listing_id)
  const seller = listing ? findProfile(state, listing.seller_id) : null
  if (!listing || !seller) throw new Error('Seller not found for this order.')

  const previousCount = Number(seller.rating_count) || 0
  const previousAvg = Number(seller.rating_avg) || 0
  const nextCount = previousCount + 1
  const nextAvg = Math.round(((previousAvg * previousCount + starValue) / nextCount) * 100) / 100

  const rating = {
    id: randomId('rating'),
    order_id: orderId,
    rater_id: DEMO_BUYER_ID,
    rated_id: seller.id,
    stars: starValue,
    created_at: new Date().toISOString(),
  }

  setState({
    ...state,
    profiles: state.profiles.map((profile) =>
      profile.id === seller.id
        ? { ...profile, rating_avg: nextAvg, rating_count: nextCount }
        : profile,
    ),
    ratings: [...state.ratings, rating],
  })

  return rating
}

function resetDemo() {
  setState(createSeedData())
}

export const actions = {
  addListing,
  createOrder,
  simulateDeposit,
  cancelOrder,
  confirmDelivery,
  rateOrder,
  resetDemo,
}
