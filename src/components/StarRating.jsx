import { StarIcon } from './Icons.jsx'

const SIZES = {
  sm: { icon: 'h-3.5 w-3.5', text: 'text-xs' },
  md: { icon: 'h-[18px] w-[18px]', text: 'text-sm' },
  lg: { icon: 'h-7 w-7', text: 'text-base' },
}

/** Read-only star display. Supports fractional averages. */
export default function StarRating({ value = 0, count, size = 'sm', showValue = false }) {
  const numeric = Number(value) || 0
  const clamped = Math.max(0, Math.min(5, numeric))
  const percent = (clamped / 5) * 100
  const { icon, text } = SIZES[size] || SIZES.sm

  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className="relative inline-flex"
        role="img"
        aria-label={`${clamped.toFixed(1)} out of 5 stars`}
      >
        <span className="flex gap-0.5 text-slate-300">
          {[0, 1, 2, 3, 4].map((i) => (
            <StarIcon key={i} className={icon} filled />
          ))}
        </span>
        <span
          className="absolute inset-y-0 left-0 flex gap-0.5 overflow-hidden text-harvest-500"
          style={{ width: `${percent}%` }}
          aria-hidden="true"
        >
          <span className="flex w-max gap-0.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <StarIcon key={i} className={`${icon} shrink-0`} filled />
            ))}
          </span>
        </span>
      </span>
      {(showValue || count != null) && (
        <span className={`font-bold text-brand-900 ${text}`}>
          {count === 0 || numeric === 0 ? 'New' : clamped.toFixed(1)}
          {count > 0 && (
            <span className="font-medium text-slate-500"> ({count})</span>
          )}
        </span>
      )}
    </span>
  )
}
