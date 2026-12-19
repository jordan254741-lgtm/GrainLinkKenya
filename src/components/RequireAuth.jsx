import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth.jsx'
import { LoadingCard } from './AsyncState.jsx'

/**
 * Protects private routes in live Supabase mode:
 *   /orders, /order/:id, /add, /profile-setup
 * Mock mode passes through so the Phase 1 demo stays zero-friction.
 */
export default function RequireAuth({ children }) {
  const auth = useAuth()
  const location = useLocation()

  if (!auth.configured) return children

  if (auth.loading) {
    return <LoadingCard label="Checking your account..." />
  }

  if (!auth.user) {
    const next = `${location.pathname}${location.search}`
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />
  }

  return children
}
