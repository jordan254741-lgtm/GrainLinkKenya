import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

const looksReal = (value) => Boolean(value && !String(value).includes('your-project-ref') && !String(value).includes('your-public-anon-key'))

export const isSupabaseConfigured = looksReal(url) && looksReal(anonKey)

/**
 * Phase 1 runs entirely in MOCK MODE using local demo data (see src/lib/store.js).
 * This client is ready for Phase 2: Supabase Auth + real database wiring.
 * It is only created when real env vars are present, so no network calls happen now.
 */
export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null
