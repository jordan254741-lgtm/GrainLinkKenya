import { comparePriceToAvg } from '../lib/pricing.js'
import { formatKES } from '../lib/format.js'

const TONES = {
  below: 'bg-brand-100 text-brand-800',
  above: 'bg-harvest-100 text-harvest-700',
  same: 'bg-slate-100 text-slate-600',
  none: 'bg-slate-100 text-slate-600',
}

/** Price comparison pill against the 7-day average price for the same grain. */
export default function PriceVsAverage({ pricePerKg, average, showAverage = true, className = '' }) {
  const comparison = comparePriceToAvg(pricePerKg, average)

  return (
    <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 ${className}`}>
      <span className={`pill ${TONES[comparison.direction]}`}>
        {comparison.label}
      </span>
      {showAverage && average != null && (
        <span className="text-xs font-medium text-slate-500">
          7-day avg: {formatKES(average)}/kg
        </span>
      )}
    </div>
  )
}
