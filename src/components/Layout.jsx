import { useEffect } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  GrainLogo,
  MarketIcon,
  PlusCircleIcon,
  ReceiptIcon,
} from './Icons.jsx'
import { useStore } from '../lib/data.jsx'
import { isProfileComplete, useAuth } from '../lib/auth.jsx'
import { sellerDisplayName } from '../lib/constants.js'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

const navItems = [
  { to: '/', label: 'Market', icon: MarketIcon, end: true },
  { to: '/add', label: 'Add Listing', icon: PlusCircleIcon, end: false },
  { to: '/orders', label: 'My Orders', icon: ReceiptIcon, end: false, badgeKey: 'orders' },
]

function initials(value) {
  return String(value || 'GL')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

export default function Layout() {
  const state = useStore()
  const auth = useAuth()
  const location = useLocation()

  const activeOrders = state.orders.filter(
    (order) => order.status === 'pending_deposit' || order.status === 'confirmed',
  ).length

  const needsProfile =
    auth.configured &&
    !auth.loading &&
    Boolean(auth.user) &&
    location.pathname !== '/profile-setup' &&
    !isProfileComplete(auth.profile)

  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />

      <header className="sticky top-0 z-30 border-b border-brand-100 bg-canvas/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 rounded-xl py-1" aria-label="GrainLink KE home">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-700 text-white shadow-sm">
              <GrainLogo className="h-6 w-6" />
            </span>
            <span className="leading-tight">
              <span className="block text-lg font-extrabold tracking-tight text-brand-900">
                GrainLink <span className="text-brand-600">KE</span>
              </span>
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Nyeri · Karatina
              </span>
            </span>
          </Link>

          {auth.loading ? (
            <span
              className="h-6 w-6 animate-spin rounded-full border-2 border-brand-100 border-t-brand-700"
              aria-label="Checking account"
            />
          ) : !auth.configured ? (
            <span className="pill border border-harvest-200 bg-harvest-50 text-harvest-700">
              <span className="h-1.5 w-1.5 rounded-full bg-harvest-500" aria-hidden="true" />
              Demo
            </span>
          ) : auth.user ? (
            <Link
              to="/profile-setup"
              className="flex min-h-[44px] items-center gap-2 rounded-xl px-2 py-1 text-left transition hover:bg-brand-50"
              aria-label="Your profile"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-700 text-xs font-extrabold text-white">
                {initials(sellerDisplayName(auth.profile) === 'GrainLink farmer' ? auth.user.email : sellerDisplayName(auth.profile))}
              </span>
              <span className="hidden max-w-[9rem] leading-tight xs:block">
                <span className="block truncate text-sm font-extrabold text-brand-900">
                  {sellerDisplayName(auth.profile)}
                </span>
                <span className="block truncate text-[11px] font-semibold text-slate-500">
                  {auth.profile?.role === 'seller' ? 'Seller account' : 'Buyer account'}
                </span>
              </span>
            </Link>
          ) : (
            <Link to="/login" className="btn-secondary min-h-[44px] px-4 py-2 text-sm">
              Sign in
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-4 sm:px-6 sm:pt-6">
        {needsProfile ? <Navigate to="/profile-setup" replace /> : <Outlet />}
      </main>

      <footer className="mx-auto w-full max-w-5xl px-4 pb-28 text-center text-xs leading-relaxed text-slate-500 sm:px-6">
        {auth.configured
          ? 'GrainLink KE · Live Supabase data — payments are still simulated.'
          : 'GrainLink KE MVP · Mock mode — no real money moves.'}
        <br className="sm:hidden" /> Phase 3: Daraja Sandbox STK Push &amp; WhatsApp bot.
      </footer>

      <nav
        className="bottom-nav fixed inset-x-0 bottom-0 z-40 border-t border-brand-100 bg-white shadow-nav"
        aria-label="Main navigation"
      >
        <div className="mx-auto grid max-w-lg grid-cols-3">
          {navItems.map((item) => {
            const Icon = item.icon
            const showBadge = item.badgeKey === 'orders' && activeOrders > 0
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative flex min-h-[64px] flex-col items-center justify-center gap-0.5 px-2 py-2 text-xs font-bold transition ${
                    isActive ? 'text-brand-700' : 'text-slate-500 hover:text-brand-700'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={`absolute top-0 h-1 w-10 rounded-b-full ${
                        isActive ? 'bg-brand-700' : 'bg-transparent'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="relative">
                      <Icon className="h-6 w-6" />
                      {showBadge && (
                        <span className="absolute -right-2.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-harvest-500 px-1 text-[10px] font-extrabold text-white">
                          {activeOrders}
                        </span>
                      )}
                    </span>
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
