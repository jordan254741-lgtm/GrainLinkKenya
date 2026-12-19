import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { isSupabaseConfigured, supabase } from './supabase.js'
import { useAuth } from './auth.jsx'
import { mockActions, useMockStore } from './store.js'
import { calculateOrderTotals } from './pricing.js'
import { GRAIN_BY_VALUE, LOCATIONS } from './constants.js'

/**
 * Unified data layer.
 *
 * - Live mode (Supabase env vars present): fetches active listings with seller
 *   profile + rating, plus the signed-in buyer's orders and ratings. Actions
 *   write to Supabase and re-fetch. Escrow amounts are recalculated by a DB
 *   trigger as well, so UI and database stay consistent.
 * - Mock mode (no env vars): uses the local demo engine (src/lib/store.js) so
 *   the Phase 1 demo flow keeps working with zero setup.
 */

const DataContext = createContext(null)

const SELLER_COLUMNS = 'id, full_name, shop_name, location, rating_avg, rating_count'

const LISTING_COLUMNS = `id, seller_id, grain_type, quantity_kg, price_per_kg, location, status, created_at, seller:profiles!listings_seller_id_fkey(${SELLER_COLUMNS})`

function friendlyError(error) {
  const message = error?.message || 'Something went wrong. Please try again.'
  const code = error?.code || ''
  if (code === '42501' || /row-level security/i.test(message)) {
    return `Permission check failed (Supabase RLS): ${message}`
  }
  if (code === '23505') return 'That record already exists.'
  if (code === 'PGRST116') return 'Record not found.'
  if (/Failed to fetch|NetworkError|Load failed/i.test(message)) {
    return 'Could not reach Supabase. Check your internet connection and .env.local.'
  }
  return message
}

function normalizeProfile(profile) {
  if (!profile) return null
  return {
    ...profile,
    rating_avg: Number(profile.rating_avg) || 0,
    rating_count: Number(profile.rating_count) || 0,
  }
}

function mergeRemoteData({ activeListings, orderListings, orders, ratings }) {
  const profiles = new Map()
  const listings = new Map()

  const addListingRow = (row) => {
    if (!row) return
    const { seller, ...rest } = row
    if (seller) profiles.set(seller.id, normalizeProfile(seller))
    listings.set(rest.id, {
      ...rest,
      quantity_kg: Number(rest.quantity_kg) || 0,
      price_per_kg: Number(rest.price_per_kg) || 0,
    })
  }

  ;(activeListings || []).forEach(addListingRow)
  ;(orderListings || []).forEach(addListingRow)

  return {
    profiles: Array.from(profiles.values()),
    listings: Array.from(listings.values()),
    orders: (orders || []).map((order) => ({
      ...order,
      quantity_kg: Number(order.quantity_kg) || 0,
      total_kes: Number(order.total_kes) || 0,
      deposit_kes: Number(order.deposit_kes) || 0,
      commission_kes: Number(order.commission_kes) || 0,
      farmer_payout_kes: Number(order.farmer_payout_kes) || 0,
    })),
    ratings: (ratings || []).map((rating) => ({
      ...rating,
      stars: Number(rating.stars) || 0,
    })),
  }
}

function createActions({ remote, refresh, user, profile }) {
  const requireUser = () => {
    if (!user?.id) throw new Error('Please sign in to continue.')
    return user
  }

  async function addListing(input) {
    if (!remote) return mockActions.addListing(input)

    const currentUser = requireUser()
    if (profile && profile.role !== 'seller' && profile.role !== 'admin') {
      throw new Error('Only seller accounts can add listings. Update your profile to Seller first.')
    }

    const grainType = String(input.grain_type || '')
    const location = String(input.location || '')
    const quantityKg = Number(input.quantity_kg)
    const pricePerKg = Number(input.price_per_kg)

    if (!GRAIN_BY_VALUE[grainType]) throw new Error('Please choose a grain type.')
    if (!LOCATIONS.includes(location)) throw new Error('Please choose a location.')
    if (!Number.isFinite(quantityKg) || quantityKg <= 0) {
      throw new Error('Quantity must be more than 0 kg.')
    }
    if (!Number.isFinite(pricePerKg) || pricePerKg <= 0) {
      throw new Error('Price must be more than KES 0 per kg.')
    }
    if (quantityKg > 1000000) throw new Error('Quantity is too large.')
    if (pricePerKg > 1000000) throw new Error('Price is too large.')

    const { data, error } = await supabase
      .from('listings')
      .insert({
        seller_id: currentUser.id,
        grain_type: grainType,
        quantity_kg: quantityKg,
        price_per_kg: pricePerKg,
        location,
        status: 'active',
      })
      .select('*')
      .single()

    if (error) throw new Error(friendlyError(error))
    await refresh()
    return data
  }

  async function createOrder({ listingId, quantityKg }) {
    if (!remote) return mockActions.createOrder({ listingId, quantityKg })

    const currentUser = requireUser()
    const qty = Number(quantityKg)
    if (!Number.isFinite(qty) || qty <= 0) {
      throw new Error('Please choose a quantity greater than 0 kg.')
    }

    const { data: listing, error: listingError } = await supabase
      .from('listings')
      .select('id, price_per_kg, quantity_kg, status')
      .eq('id', listingId)
      .single()
    if (listingError) throw new Error(friendlyError(listingError))
    if (!listing || listing.status !== 'active') {
      throw new Error('This listing is already sold out.')
    }
    if (qty > Number(listing.quantity_kg)) {
      throw new Error(`Only ${Number(listing.quantity_kg)} kg is available.`)
    }

    // Calculations match the DB trigger (round to whole shillings).
    const totals = calculateOrderTotals(qty, listing.price_per_kg)

    const { data, error } = await supabase
      .from('orders')
      .insert({
        listing_id: listingId,
        buyer_id: currentUser.id,
        quantity_kg: qty,
        total_kes: totals.total_kes,
        deposit_kes: totals.deposit_kes,
        commission_kes: totals.commission_kes,
        farmer_payout_kes: totals.farmer_payout_kes,
        status: 'pending_deposit',
      })
      .select('*')
      .single()

    if (error) throw new Error(friendlyError(error))
    await refresh()
    return data
  }

  async function simulateDeposit(orderId) {
    if (!remote) return mockActions.simulateDeposit(orderId)

    const currentUser = requireUser()
    const { data, error } = await supabase
      .from('orders')
      .update({ status: 'confirmed' })
      .eq('id', orderId)
      .eq('buyer_id', currentUser.id)
      .eq('status', 'pending_deposit')
      .select('*')
      .maybeSingle()

    if (error) throw new Error(friendlyError(error))
    if (!data) throw new Error('This order is not waiting for a deposit.')
    await refresh()
    return data
  }

  async function cancelOrder(orderId) {
    if (!remote) return mockActions.cancelOrder(orderId)

    const currentUser = requireUser()
    const { data, error } = await supabase
      .from('orders')
      .update({ status: 'cancelled' })
      .eq('id', orderId)
      .eq('buyer_id', currentUser.id)
      .eq('status', 'pending_deposit')
      .select('*')
      .maybeSingle()

    if (error) throw new Error(friendlyError(error))
    if (!data) throw new Error('Only orders waiting for a deposit can be cancelled here.')
    await refresh()
    return data
  }

  async function confirmDelivery(orderId) {
    if (!remote) return mockActions.confirmDelivery(orderId)

    const currentUser = requireUser()
    const { data, error } = await supabase
      .from('orders')
      .update({ status: 'delivered' })
      .eq('id', orderId)
      .eq('buyer_id', currentUser.id)
      .eq('status', 'confirmed')
      .select('*')
      .maybeSingle()

    if (error) throw new Error(friendlyError(error))
    if (!data) throw new Error('Only confirmed orders can be marked as delivered.')
    await refresh()
    return data
  }

  async function rateOrder(orderId, stars) {
    if (!remote) return mockActions.rateOrder(orderId, stars)

    const currentUser = requireUser()
    const starValue = Math.round(Number(stars))
    if (!Number.isFinite(starValue) || starValue < 1 || starValue > 5) {
      throw new Error('Please choose between 1 and 5 stars.')
    }

    const { data: orderRow, error: orderError } = await supabase
      .from('orders')
      .select('id, status, listing:listings!orders_listing_id_fkey(seller_id)')
      .eq('id', orderId)
      .single()
    if (orderError) throw new Error(friendlyError(orderError))
    if (!orderRow || orderRow.status !== 'delivered') {
      throw new Error('You can rate a seller after delivery is confirmed.')
    }
    const sellerId = orderRow.listing?.seller_id
    if (!sellerId) throw new Error('Seller not found for this order.')

    const { data, error } = await supabase
      .from('ratings')
      .insert({
        order_id: orderId,
        rater_id: currentUser.id,
        rated_id: sellerId,
        stars: starValue,
      })
      .select('*')
      .single()

    if (error) throw new Error(friendlyError(error))
    await refresh()
    return data
  }

  async function resetDemo() {
    if (!remote) {
      mockActions.resetDemo()
      await refresh()
    }
  }

  return {
    addListing,
    createOrder,
    simulateDeposit,
    cancelOrder,
    confirmDelivery,
    rateOrder,
    resetDemo,
  }
}

export function DataProvider({ children }) {
  const auth = useAuth()
  const mockState = useMockStore()
  const [remote, setRemote] = useState({
    listings: [],
    profiles: [],
    orders: [],
    ratings: [],
    loading: isSupabaseConfigured,
    error: '',
  })

  const userId = auth.user?.id || null

  const loadRemote = useCallback(
    async (showLoading = false) => {
      if (!isSupabaseConfigured) return
      if (showLoading) {
        setRemote((prev) => ({ ...prev, loading: true, error: '' }))
      }

      try {
        const { data: activeRows, error: activeError } = await supabase
          .from('listings')
          .select(LISTING_COLUMNS)
          .eq('status', 'active')
          .order('created_at', { ascending: false })
        if (activeError) throw activeError

        let orders = []
        let orderListings = []
        let ratings = []

        if (userId) {
          const { data: orderRows, error: ordersError } = await supabase
            .from('orders')
            .select('*')
            .eq('buyer_id', userId)
            .order('created_at', { ascending: false })
          if (ordersError) throw ordersError
          orders = orderRows || []

          const listingIds = [...new Set(orders.map((order) => order.listing_id))]
          if (listingIds.length > 0) {
            const { data: listingRows, error: listingsError } = await supabase
              .from('listings')
              .select(LISTING_COLUMNS)
              .in('id', listingIds)
            if (listingsError) throw listingsError
            orderListings = listingRows || []
          }

          const { data: ratingRows, error: ratingsError } = await supabase
            .from('ratings')
            .select('*')
            .eq('rater_id', userId)
          if (ratingsError) throw ratingsError
          ratings = ratingRows || []
        }

        const merged = mergeRemoteData({
          activeListings: activeRows || [],
          orderListings,
          orders,
          ratings,
        })
        setRemote({ ...merged, loading: false, error: '' })
      } catch (error) {
        console.error('[GrainLink] Supabase load failed:', error)
        setRemote((prev) => ({
          ...prev,
          loading: false,
          error: friendlyError(error),
        }))
      }
    },
    [userId],
  )

  useEffect(() => {
    if (!isSupabaseConfigured) return
    loadRemote(true)
  }, [loadRemote])

  const actions = useMemo(
    () =>
      createActions({
        remote: isSupabaseConfigured,
        refresh: () => loadRemote(false),
        user: auth.user,
        profile: auth.profile,
      }),
    [auth.profile, auth.user, loadRemote],
  )

  const value = useMemo(() => {
    if (!isSupabaseConfigured) {
      return {
        state: {
          ...mockState,
          loading: false,
          error: '',
          refresh: async () => {},
        },
        actions,
      }
    }
    return {
      state: {
        ...remote,
        refresh: () => loadRemote(false),
      },
      actions,
    }
  }, [actions, loadRemote, mockState, remote])

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useStore() {
  const context = useContext(DataContext)
  if (!context) throw new Error('useStore must be used inside DataProvider')
  return context.state
}

export function useActions() {
  const context = useContext(DataContext)
  if (!context) throw new Error('useActions must be used inside DataProvider')
  return context.actions
}

/* Shared selectors (same shape in mock and live mode). */
export function findProfile(currentState, id) {
  return currentState.profiles.find((profile) => profile.id === id) || null
}

export function findListing(currentState, id) {
  return currentState.listings.find((listing) => listing.id === id) || null
}
