export const DEPOSIT_RATE = 0.1
export const COMMISSION_RATE = 0.03
export const PAYOUT_RATE = 0.97
export const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000

/**
 * Escrow math (whole shillings):
 *   total      = quantity_kg * price_per_kg
 *   deposit    = 10% of total (paid now via M-Pesa)
 *   commission = 3% of total (GrainLink fee)
 *   payout     = total - commission (97% to the farmer after delivery)
 *
 * Example: KES 55,000 -> KES 5,500 deposit, KES 1,650 commission, KES 53,350 payout.
 */
export function calculateOrderTotals(quantityKg, pricePerKg) {
  const total = Math.round(Number(quantityKg) * Number(pricePerKg))
  const deposit = Math.round(total * DEPOSIT_RATE)
  const commission = Math.round(total * COMMISSION_RATE)
  const payout = total - commission
  return {
    total_kes: total,
    deposit_kes: deposit,
    commission_kes: commission,
    farmer_payout_kes: payout,
  }
}

/**
 * Average price per kg for a grain type across active listings created in the
 * last 7 days. Returns null when there are no recent listings.
 */
export function average7DayPrice(listings, grainType, now = Date.now()) {
  const cutoff = now - SEVEN_DAYS_MS
  const recent = listings.filter((listing) => {
    if (listing.grain_type !== grainType) return false
    if (listing.status !== 'active') return false
    const createdAt = new Date(listing.created_at).getTime()
    return Number.isFinite(createdAt) && createdAt >= cutoff && createdAt <= now + 60_000
  })
  if (recent.length === 0) return null
  const sum = recent.reduce((acc, listing) => acc + Number(listing.price_per_kg), 0)
  return sum / recent.length
}

/**
 * Compare a price against the 7-day average. Returns a display-friendly object
 * with direction: 'below' | 'above' | 'same' | 'none'.
 */
export function comparePriceToAvg(pricePerKg, average) {
  if (average == null || Number.isNaN(Number(average))) {
    return { direction: 'none', diff: 0, label: 'No 7-day average yet', average: null }
  }
  const diff = Math.round(Number(pricePerKg) - Number(average))
  if (diff === 0) {
    return { direction: 'same', diff: 0, label: 'At 7-day average', average }
  }
  if (diff < 0) {
    return {
      direction: 'below',
      diff: Math.abs(diff),
      label: `KES ${Math.abs(diff)} below 7-day avg`,
      average,
    }
  }
  return {
    direction: 'above',
    diff,
    label: `KES ${diff} above 7-day avg`,
    average,
  }
}
