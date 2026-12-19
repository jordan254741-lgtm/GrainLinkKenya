const kesFormatter = new Intl.NumberFormat('en-KE', {
  maximumFractionDigits: 0,
})

const numberFormatter = new Intl.NumberFormat('en-KE', {
  maximumFractionDigits: 2,
})

/** Format a whole-shilling amount: 55000 -> "KES 55,000". */
export function formatKES(amount) {
  const value = Number(amount) || 0
  return `KES ${kesFormatter.format(Math.round(value))}`
}

/** Format a quantity, e.g. 1200 -> "1,200". */
export function formatQty(quantity) {
  return numberFormatter.format(Number(quantity) || 0)
}

export function formatPhone(phone) {
  return String(phone || '').trim()
}

export function formatDate(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-KE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

/** Normalise a Kenyan phone number for validation. Accepts 07xx, 01xx, +2547xx, 2547xx. */
export function normaliseKenyanPhone(raw) {
  const digits = String(raw || '').replace(/[^\d+]/g, '').replace(/^\+/, '')
  if (/^0[17]\d{8}$/.test(digits)) return digits
  if (/^254[17]\d{8}$/.test(digits)) return digits
  return null
}

/** Normalise a valid Kenyan number to local 07... / 01... format. */
export function toLocalKenyanPhone(raw) {
  const normalised = normaliseKenyanPhone(raw)
  if (!normalised) return ''
  return normalised.startsWith('254') ? `0${normalised.slice(3)}` : normalised
}

export function maskPhone(raw) {
  const normalised = normaliseKenyanPhone(raw)
  if (!normalised) return String(raw || '')
  const local = normalised.startsWith('254') ? `0${normalised.slice(3)}` : normalised
  return `${local.slice(0, 4)} ••• ${local.slice(-3)}`
}
