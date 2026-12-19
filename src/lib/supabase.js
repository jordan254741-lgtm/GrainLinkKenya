import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

const looksReal = (value) => Boolean(value && !String(value).includes('your-project-ref') && !String(value).includes('your-public-anon-key'))

export const isSupabaseConfigured = looksReal(url) && looksReal(anonKey)

/**
 * Live mode when VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are real values.
 * When they are missing, the app automatically falls back to MOCK MODE using
 * local demo data (see src/lib/store.js) — no network calls are made.
 */
export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null
