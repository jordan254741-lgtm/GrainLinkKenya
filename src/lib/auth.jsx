import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { isSupabaseConfigured, supabase } from './supabase.js'
import { DEMO_BUYER_ID } from './mockData.js'
import { PROFILE_LOCATIONS } from './constants.js'
import { normaliseKenyanPhone, toLocalKenyanPhone } from './format.js'

const AuthContext = createContext(null)

const DEMO_PROFILE = {
  id: DEMO_BUYER_ID,
  full_name: 'Demo Buyer',
  phone: '0712345678',
  role: 'buyer',
  shop_name: 'Nyeri Corner Shop (Demo)',
  location: 'Nyeri',
  rating_avg: 0,
  rating_count: 0,
}

/**
 * A profile needs these fields before the user can use protected pages.
 * full_name + phone + location always; shop_name for buyers (sellers can use
 * their full name on listings).
 */
export function isProfileComplete(profile) {
  if (!profile) return false
  if (!profile.full_name || !String(profile.full_name).trim()) return false
  if (!profile.phone || !normaliseKenyanPhone(profile.phone)) return false
  if (!['buyer', 'seller', 'admin'].includes(profile.role)) return false
  if (!profile.location || !PROFILE_LOCATIONS.includes(profile.location)) return false
  if (profile.role === 'buyer' && (!profile.shop_name || !String(profile.shop_name).trim())) {
    return false
  }
  return true
}

export function AuthProvider({ children }) {
  const [initialLoading, setInitialLoading] = useState(isSupabaseConfigured)
  const [session, setSession] = useState(null)
  const [profileState, setProfileState] = useState({
    userId: null,
    profile: null,
    loading: false,
    error: '',
  })

  const activeUserId = session?.user?.id || null

  // Restore session + listen for sign in / sign out.
  useEffect(() => {
    if (!isSupabaseConfigured) return undefined
    let active = true

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return
        if (error) {
          setProfileState((prev) => ({ ...prev, error: error.message }))
        }
        setSession(data?.session ?? null)
        setInitialLoading(false)
      })
      .catch((error) => {
        if (!active) return
        setProfileState((prev) => ({ ...prev, error: error.message || 'Could not load session.' }))
        setInitialLoading(false)
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null)
      setInitialLoading(false)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  // Load the matching profiles row whenever the auth user changes.
  useEffect(() => {
    if (!isSupabaseConfigured) return undefined
    if (!activeUserId) {
      setProfileState({ userId: null, profile: null, loading: false, error: '' })
      return undefined
    }

    let active = true
    setProfileState({ userId: activeUserId, profile: null, loading: true, error: '' })

    supabase
      .from('profiles')
      .select('*')
      .eq('id', activeUserId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return
        if (error) {
          setProfileState({
            userId: activeUserId,
            profile: null,
            loading: false,
            error: error.message,
          })
        } else {
          setProfileState({
            userId: activeUserId,
            profile: data ?? null,
            loading: false,
            error: '',
          })
        }
      })

    return () => {
      active = false
    }
  }, [activeUserId])

  const refreshProfile = useCallback(async () => {
    if (!isSupabaseConfigured || !activeUserId) return null
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', activeUserId)
      .maybeSingle()
    if (error) {
      setProfileState({
        userId: activeUserId,
        profile: null,
        loading: false,
        error: error.message,
      })
      throw new Error(error.message)
    }
    setProfileState({
      userId: activeUserId,
      profile: data ?? null,
      loading: false,
      error: '',
    })
    return data ?? null
  }, [activeUserId])

  const signOut = useCallback(async () => {
    if (!isSupabaseConfigured) return
    await supabase.auth.signOut()
    setSession(null)
    setProfileState({ userId: null, profile: null, loading: false, error: '' })
  }, [])

  /**
   * Create or update the signed-in user's profile row.
   * Phone is stored in local 07... format so it is ready for Daraja in Phase 3.
   */
  const saveProfile = useCallback(
    async (input) => {
      const payload = {
        full_name: String(input.full_name || '').trim(),
        phone: toLocalKenyanPhone(input.phone),
        role: input.role,
        shop_name: String(input.shop_name || '').trim() || null,
        location: input.location,
      }

      if (!isSupabaseConfigured) {
        return { ...DEMO_PROFILE, ...payload }
      }
      if (!activeUserId) {
        throw new Error('Your session expired. Please sign in again.')
      }

      const { data, error } = await supabase
        .from('profiles')
        .upsert({ id: activeUserId, ...payload })
        .select('*')
        .single()

      if (error) throw new Error(error.message)

      setProfileState({
        userId: activeUserId,
        profile: data ?? null,
        loading: false,
        error: '',
      })
      return data
    },
    [activeUserId],
  )

  const value = useMemo(() => {
    // Mock mode behaves as a pre-authenticated demo buyer so Phase 1 demos
    // remain zero-friction without a backend.
    if (!isSupabaseConfigured) {
      return {
        configured: false,
        loading: false,
        user: { id: DEMO_BUYER_ID, email: 'demo@grainlink.co.ke' },
        profile: DEMO_PROFILE,
        profileError: '',
        refreshProfile: async () => DEMO_PROFILE,
        saveProfile: async (input) => ({ ...DEMO_PROFILE, ...input }),
        signOut: async () => {},
      }
    }

    const profile =
      activeUserId && profileState.userId === activeUserId ? profileState.profile : null
    const loading =
      initialLoading ||
      (Boolean(activeUserId) &&
        (profileState.userId !== activeUserId || profileState.loading))

    return {
      configured: true,
      loading,
      user: session?.user ?? null,
      profile,
      profileError:
        activeUserId && profileState.userId === activeUserId ? profileState.error : '',
      refreshProfile,
      saveProfile,
      signOut,
    }
  }, [activeUserId, initialLoading, profileState, refreshProfile, saveProfile, session, signOut])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
