import { Link } from 'react-router-dom'
import { ChevronRightIcon, MapPinIcon } from './Icons.jsx'
import StarRating from './StarRating.jsx'
import PriceVsAverage from './PriceVsAverage.jsx'
import { grainInfo, sellerDisplayName } from '../lib/constants.js'
import { formatKES, formatQty } from '../lib/format.js'

export default function ListingCard({ listing, seller, average }) {
  const grain = grainInfo(listing.grain_type)
  const ratingCount = seller?.rating_count ?? 0
  const ratingAvg = seller?.rating_avg ?? 0

  return (
    <Link
      to={`/listing/${listing.id}`}
      className="card flex flex-col p-4 transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md active:scale-[0.99]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl ${grain.tile}`}
            aria-hidden="true"
          >
            {grain.emoji}
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-lg font-extrabold leading-tight text-brand-900">
              {grain.label}
            </h3>
            <p className="mt-0.5 flex items-center gap-1 text-sm font-medium text-slate-600">
              <MapPinIcon className="h-3.5 w-3.5 shrink-0 text-brand-600" />
              {listing.location}
              {grain.swahili ? <span className="text-slate-400">· {grain.swahili}</span> : null}
            </p>
          </div>
        </div>
        <span className="pill shrink-0 bg-brand-50 text-brand-700">
          {formatQty(listing.quantity_kg)} kg left
        </span>
      </div>

      <div className="mt-4">
        <p className="flex items-baseline gap-1">
          <span className="text-2xl font-extrabold tracking-tight text-brand-900">
            {formatKES(listing.price_per_kg)}
          </span>
          <span className="text-sm font-semibold text-slate-500">/ kg</span>
        </p>
        <PriceVsAverage
          pricePerKg={listing.price_per_kg}
          average={average}
          className="mt-2"
        />
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-brand-50 pt-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-brand-900">
            {sellerDisplayName(seller)}
          </p>
          <div className="mt-0.5">
            <StarRating value={ratingAvg} count={ratingCount} size="sm" />
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-0.5 text-sm font-extrabold text-brand-700">
          Order
          <ChevronRightIcon className="h-4 w-4" />
        </span>
      </div>
    </Link>
  )
}
