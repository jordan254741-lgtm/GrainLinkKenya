import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeftIcon, CheckIcon, GrainLogo, ShieldIcon } from '../components/Icons.jsx'
import { useAuth } from '../lib/auth.jsx'
import { isSupabaseConfigured, supabase } from '../lib/supabase.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function safeNext(raw) {
  const value = String(raw || '')
  if (!value.startsWith('/') || value.startsWith('//')) return '/'
  return value
}

export default function Login() {
  const auth = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const next = safeNext(searchParams.get('next'))

  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState('email')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  // Surface magic-link / OTP callback errors sent back in the URL hash.
  useEffect(() => {
    if (typeof window === 'undefined') return
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    const description = hash.get('error_description') || hash.get('error')
    if (description) {
      setError(description.replace(/\+/g, ' '))
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
  }, [])

  if (auth.configured && !auth.loading && auth.user) {
    return <Navigate to={next} replace />
  }

  const handleSendCode = async (event) => {
    event?.preventDefault()
    const trimmed = email.trim().toLowerCase()
    if (!EMAIL_PATTERN.test(trimmed)) {
      setError('Enter a valid email address, e.g. wanjiku@gmail.com.')
      return
    }
    setError('')
    setInfo('')

    if (!isSupabaseConfigured) {
      setInfo(
        'Demo mode is on: no Supabase keys are set, so sign-in is disabled. Use the demo marketplace below, or add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local to go live.',
      )
      return
    }

    setBusy('send')
    try {
      const { error: sendError } = await supabase.auth.signInWithOtp({
        email: trimmed,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: `${window.location.origin}/`,
        },
      })
      if (sendError) throw sendError
      setStep('code')
      setCode('')
      setInfo(`We sent a sign-in email to ${trimmed}. Open the link on this phone to sign in, or enter the 6-digit code from the email below.`)
    } catch (err) {
      setError(err?.message || 'Could not send the sign-in email. Please try again.')
    } finally {
      setBusy('')
    }
  }

  const handleVerifyCode = async (event) => {
    event.preventDefault()
    const token = code.replace(/\s+/g, '')
    if (!/^\d{6,10}$/.test(token)) {
      setError('Enter the 6-digit code from your email.')
      return
    }
    if (!isSupabaseConfigured) {
      setError('Sign-in is disabled in demo mode.')
      return
    }
    setError('')
    setBusy('verify')
    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token,
        type: 'email',
      })
      if (verifyError) throw verifyError
      navigate(next, { replace: true })
    } catch (err) {
      setError(err?.message || 'That code is invalid or has expired. Request a new one.')
    } finally {
      setBusy('')
    }
  }

  const resetEmailStep = () => {
    setStep('email')
    setCode('')
    setError('')
    setInfo('')
  }

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-brand-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 rounded-xl py-1" aria-label="GrainLink KE home">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-700 text-white shadow-sm">
              <GrainLogo className="h-6 w-6" />
            </span>
            <span className="leading-tight">
              <span className="block text-lg font-extrabold tracking-tight text-brand-900">
                GrainLink <span className="text-brand-600">KE</span>
              </span>
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Soko la Nafaka
              </span>
            </span>
          </Link>
          <span className="pill bg-brand-50 text-brand-700">
            {isSupabaseConfigured ? 'Email sign-in' : 'Demo mode'}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-4 pb-12 pt-6 sm:px-6">
        <div className="rounded-2xl bg-gradient-to-br from-brand-700 via-brand-700 to-brand-800 p-5 text-white shadow-card sm:p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-harvest-100">
            Karibu GrainLink KE
          </p>
          <h1 className="mt-2 text-2xl font-extrabold leading-tight sm:text-3xl">
            Sign in to order grain or sell your harvest.
          </h1>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-brand-50">
            Browse the marketplace freely. Sign in with your email when you are ready to order
            or post a listing — no password to remember.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5">
              <CheckIcon className="h-4 w-4 text-harvest-200" />
              No password
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5">
              <ShieldIcon className="h-4 w-4 text-harvest-200" />
              Secure email link
            </span>
          </div>
        </div>

        {!isSupabaseConfigured && (
          <div className="mt-4 flex items-start gap-2 rounded-2xl border border-harvest-200 bg-harvest-50 p-4 text-sm leading-relaxed text-harvest-700">
            <span className="mt-0.5 text-base" aria-hidden="true">
              ⚠️
            </span>
            <p>
              <strong>Demo mode:</strong> Supabase keys are not configured, so this screen is
              preview-only. The marketplace, ordering and mock M-Pesa flow still work locally
              with sample data.
            </p>
          </div>
        )}

        <section className="card mt-4 p-5 sm:p-6">
          {step === 'email' ? (
            <form onSubmit={handleSendCode} noValidate>
              <label htmlFor="login-email" className="label">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck="false"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  setError('')
                  setInfo('')
                }}
                placeholder="e.g. wanjiku@gmail.com"
                className={`input ${error ? 'border-red-400' : ''}`}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'login-error' : 'login-email-help'}
              />
              {error ? (
                <p id="login-error" className="mt-1.5 text-sm font-semibold text-red-600">
                  {error}
                </p>
              ) : (
                <p id="login-email-help" className="mt-1.5 text-xs leading-relaxed text-slate-500">
                  We will email you a secure link and a 6-digit code. New emails create a
                  GrainLink account automatically.
                </p>
              )}

              {info && (
                <p className="mt-3 rounded-xl bg-brand-50 px-3 py-2.5 text-sm font-semibold leading-relaxed text-brand-800">
                  {info}
                </p>
              )}

              <button type="submit" disabled={busy === 'send'} className="btn-primary mt-4 w-full">
                {busy === 'send' ? (
                  <>
                    <span
                      className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white"
                      aria-hidden="true"
                    />
                    Sending...
                  </>
                ) : (
                  'Send sign-in code'
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyCode} noValidate>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-brand-900">Check your email</h2>
                  <p className="mt-0.5 break-all text-sm text-slate-600">{email.trim()}</p>
                </div>
                <button
                  type="button"
                  onClick={resetEmailStep}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl px-2 text-xs font-bold text-brand-700 hover:bg-brand-50"
                >
                  <ArrowLeftIcon className="h-4 w-4" />
                  Change
                </button>
              </div>

              {info && (
                <p className="mt-3 rounded-xl bg-brand-50 px-3 py-2.5 text-xs font-semibold leading-relaxed text-brand-800">
                  {info}
                </p>
              )}

              <label htmlFor="login-code" className="label mt-4">
                6-digit code
              </label>
              <input
                id="login-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={10}
                value={code}
                onChange={(event) => {
                  setCode(event.target.value)
                  setError('')
                }}
                placeholder="123456"
                className={`input text-center text-2xl font-extrabold tracking-[0.35em] ${
                  error ? 'border-red-400' : ''
                }`}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'login-error' : undefined}
              />
              {error && (
                <p id="login-error" className="mt-1.5 text-sm font-semibold text-red-600">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy === 'verify'}
                className="btn-primary mt-4 w-full"
              >
                {busy === 'verify' ? (
                  <>
                    <span
                      className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white"
                      aria-hidden="true"
                    />
                    Verifying...
                  </>
                ) : (
                  'Verify & sign in'
                )}
              </button>
              <button
                type="button"
                onClick={handleSendCode}
                disabled={busy === 'send' || busy === 'verify'}
                className="btn-secondary mt-2 w-full"
              >
                {busy === 'send' ? 'Resending...' : 'Resend email'}
              </button>
              <p className="mt-3 text-center text-xs leading-relaxed text-slate-500">
                The code expires after a short time. If you opened the sign-in link from
                another tab, you are already signed in there.
              </p>
            </form>
          )}
        </section>

        <div className="mt-5 text-center">
          <Link to="/" className="btn-ghost mx-auto">
            <ArrowLeftIcon className="h-4 w-4" />
            Browse the marketplace without signing in
          </Link>
        </div>

        <p className="mt-4 text-center text-xs leading-relaxed text-slate-500">
          GrainLink is currently in MVP testing. M-Pesa payments are simulated — no real money
          moves.
        </p>
      </main>
    </div>
  )
}
