import { useMemo, useState } from 'react'
import ListingCard from '../components/ListingCard.jsx'
import { ErrorCard, LoadingCard } from '../components/AsyncState.jsx'
import { CloseIcon, SearchIcon } from '../components/Icons.jsx'
import {
  GRAIN_OPTIONS,
  LOCATIONS,
  grainInfo,
  sellerDisplayName,
} from '../lib/constants.js'
import { average7DayPrice } from '../lib/pricing.js'
import { useStore } from '../lib/data.jsx'

export default function Marketplace() {
  const state = useStore()
  const [query, setQuery] = useState('')
  const [grainFilter, setGrainFilter] = useState('all')
  const [locationFilter, setLocationFilter] = useState('all')

  const activeListings = useMemo(
    () =>
      state.listings
        .filter((listing) => listing.status === 'active')
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
    [state.listings],
  )

  const activeRegions = useMemo(
    () => new Set(activeListings.map((listing) => listing.location)).size,
    [activeListings],
  )

  const filteredListings = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return activeListings.filter((listing) => {
      if (grainFilter !== 'all' && listing.grain_type !== grainFilter) return false
      if (locationFilter !== 'all' && listing.location !== locationFilter) return false
      if (!needle) return true
      const grain = grainInfo(listing.grain_type)
      const seller = state.profiles.find((profile) => profile.id === listing.seller_id)
      const haystack = [
        grain.label,
        grain.swahili,
        grain.value.replace('_', ' '),
        listing.location,
        sellerDisplayName(seller),
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(needle)
    })
  }, [activeListings, grainFilter, locationFilter, query, state.profiles])

  const hasFilters = Boolean(query.trim()) || grainFilter !== 'all' || locationFilter !== 'all'

  const clearFilters = () => {
    setQuery('')
    setGrainFilter('all')
    setLocationFilter('all')
  }

  if (state.loading) {
    return <LoadingCard label="Loading fresh listings..." />
  }

  if (state.error) {
    return (
      <ErrorCard
        message={state.error}
        onRetry={() => state.refresh()}
        title="Could not load the market"
      />
    )
  }

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-700 via-brand-700 to-brand-800 p-5 text-white shadow-card sm:p-7">
        <div
          className="pointer-events-none absolute -right-12 -top-14 h-44 w-44 rounded-full bg-harvest-400/20"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-white/5"
          aria-hidden="true"
        />
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-harvest-100">
            <span className="h-1.5 w-1.5 rounded-full bg-harvest-300" aria-hidden="true" />
            Soko la Nafaka · Nyeri &amp; Karatina
          </span>
          <h1 className="mt-3 text-2xl font-extrabold leading-tight xs:text-[28px] sm:text-3xl">
            Karibu! Buy grain straight from the farm.
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-brand-50 sm:text-base">
            Quality maize, beans, green grams and Pishori rice from trusted farmers.
            Simple prices. Fair pay for farmers.
          </p>

          <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold sm:text-sm">
            <span className="rounded-lg bg-white/10 px-3 py-1.5">
              {activeListings.length} listings
            </span>
            <span className="rounded-lg bg-white/10 px-3 py-1.5">
              {activeRegions} regions
            </span>
            <span className="rounded-lg bg-white/10 px-3 py-1.5">
              10% deposit · 3% fee
            </span>
          </div>
        </div>
      </section>

      {/* Search + filters */}
      <section className="mt-4 space-y-3" aria-label="Search and filter listings">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search grain, region or farmer..."
            aria-label="Search listings"
            className="input pl-11 pr-11"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
            >
              <CloseIcon className="h-5 w-5" />
            </button>
          )}
        </div>

        <div>
          <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
            Grain
          </p>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setGrainFilter('all')}
              aria-pressed={grainFilter === 'all'}
              className={`chip ${grainFilter === 'all' ? 'chip-active' : ''}`}
            >
              All grains
            </button>
            {GRAIN_OPTIONS.map((grain) => (
              <button
                key={grain.value}
                type="button"
                onClick={() => setGrainFilter(grain.value)}
                aria-pressed={grainFilter === grain.value}
                className={`chip ${grainFilter === grain.value ? 'chip-active' : ''}`}
              >
                <span aria-hidden="true">{grain.emoji}</span>
                {grain.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
            Region
          </p>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setLocationFilter('all')}
              aria-pressed={locationFilter === 'all'}
              className={`chip ${locationFilter === 'all' ? 'chip-active' : ''}`}
            >
              All regions
            </button>
            {LOCATIONS.map((location) => (
              <button
                key={location}
                type="button"
                onClick={() => setLocationFilter(location)}
                aria-pressed={locationFilter === location}
                className={`chip ${locationFilter === location ? 'chip-active' : ''}`}
              >
                {location}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Results */}
      <section className="mt-5" aria-live="polite">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-brand-900">
            {filteredListings.length === activeListings.length
              ? 'Fresh listings'
              : `${filteredListings.length} of ${activeListings.length} listings`}
          </h2>
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="btn-ghost min-h-[40px] px-2">
              Clear filters
            </button>
          )}
        </div>

        {filteredListings.length === 0 ? (
          <div className="card flex flex-col items-center px-5 py-10 text-center">
            <span className="text-4xl" aria-hidden="true">
              🔍
            </span>
            <h3 className="mt-3 text-lg font-extrabold text-brand-900">No grain found</h3>
            <p className="mt-1 max-w-xs text-sm text-slate-600">
              Try another grain or region, or clear your filters to see everything.
            </p>
            <button type="button" onClick={clearFilters} className="btn-primary mt-5 w-full xs:w-auto">
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredListings.map((listing) => {
              const seller = state.profiles.find((profile) => profile.id === listing.seller_id)
              const average = average7DayPrice(state.listings, listing.grain_type)
              return (
                <ListingCard
                  key={listing.id}
                  listing={listing}
                  seller={seller}
                  average={average}
                />
              )
            })}
          </div>
        )}

        <p className="mt-5 text-center text-xs leading-relaxed text-slate-500">
          Prices are per kg. “7-day avg” is the average price of active listings for the
          same grain from the last 7 days.
        </p>
      </section>
    </div>
  )
}
