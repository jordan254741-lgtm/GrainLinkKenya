import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  GrainLogo,
  MarketIcon,
  PlusCircleIcon,
  ReceiptIcon,
} from './Icons.jsx'
import { useStore } from '../lib/store.js'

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

export default function Layout() {
  const state = useStore()
  const activeOrders = state.orders.filter(
    (order) => order.status === 'pending_deposit' || order.status === 'confirmed',
  ).length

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

          <span className="pill border border-harvest-200 bg-harvest-50 text-harvest-700">
            <span className="h-1.5 w-1.5 rounded-full bg-harvest-500" aria-hidden="true" />
            Demo
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-4 sm:px-6 sm:pt-6">
        <Outlet />
      </main>

      <footer className="mx-auto w-full max-w-5xl px-4 pb-28 text-center text-xs leading-relaxed text-slate-500 sm:px-6">
        GrainLink KE MVP · Mock mode — no real money moves.
        <br className="sm:hidden" /> M-Pesa Daraja & WhatsApp bot arrive in Phase 2.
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
