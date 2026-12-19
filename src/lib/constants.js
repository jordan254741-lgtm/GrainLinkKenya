export const GRAIN_OPTIONS = [
  { value: 'maize', label: 'Maize', swahili: 'Mahindi', emoji: '🌽', tile: 'bg-harvest-50' },
  { value: 'beans', label: 'Beans', swahili: 'Maharagwe', emoji: '🫘', tile: 'bg-red-50' },
  { value: 'green_grams', label: 'Green Grams', swahili: 'Ndengu', emoji: '🌱', tile: 'bg-emerald-50' },
  { value: 'rice', label: 'Pishori Rice', swahili: 'Mchele wa Pishori', emoji: '🍚', tile: 'bg-slate-50' },
  { value: 'millet', label: 'Millet', swahili: 'Wimbi', emoji: '🌾', tile: 'bg-amber-50' },
  { value: 'sorghum', label: 'Sorghum', swahili: 'Mtama', emoji: '🌾', tile: 'bg-orange-50' },
]

export const GRAIN_BY_VALUE = Object.fromEntries(GRAIN_OPTIONS.map((g) => [g.value, g]))

export const LOCATIONS = ['Meru', 'Narok', 'Mwea', 'Nyeri', 'Karatina']

export const PROFILE_LOCATIONS = ['Nyeri', 'Karatina', 'Meru', 'Narok', 'Mwea']

/** Name shown for a seller/buyer profile across the app. */
export function sellerDisplayName(profile) {
  if (!profile) return 'GrainLink farmer'
  return (
    String(profile.shop_name || '').trim() ||
    String(profile.full_name || '').trim() ||
    'GrainLink farmer'
  )
}

export const ORDER_STATUS = {
  pending_deposit: {
    label: 'Waiting for deposit',
    hint: 'Deposit not paid yet',
    pill: 'bg-harvest-100 text-harvest-700',
  },
  confirmed: {
    label: 'Deposit paid — confirmed',
    hint: 'Farmer is preparing your grain',
    pill: 'bg-blue-100 text-blue-800',
  },
  delivered: {
    label: 'Delivered',
    hint: 'Payout released to farmer',
    pill: 'bg-brand-100 text-brand-800',
  },
  cancelled: {
    label: 'Cancelled',
    hint: 'This order was cancelled',
    pill: 'bg-slate-200 text-slate-600',
  },
}

export function grainInfo(value) {
  return (
    GRAIN_BY_VALUE[value] || {
      value,
      label: value,
      swahili: '',
      emoji: '🌾',
      tile: 'bg-brand-50',
    }
  )
}
