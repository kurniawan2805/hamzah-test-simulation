/* eslint-disable react-refresh/only-export-components */

import { lazy, Suspense, useCallback, useState, type ReactNode } from 'react'
import { AuthContext, useAppAuth, type AuthContextValue, type UserRole } from './auth-context'
import { cloudEnabled } from './runtime-mode'
import type { UserTier } from '../types'
import { TierBadge } from '../components/tier-badge'

export { useAppAuth }
export type { UserRole }

// Clerk is disabled in local development and in the demo runtime: its code
// is code-split and only downloaded for the production cloud runtime.
const ClerkAuthProvider = lazy(() =>
  import('./auth-clerk').then((module) => ({ default: module.ClerkAuthProvider })),
)
const ClerkSignIn = lazy(() => import('./auth-clerk').then((module) => ({ default: module.ClerkSignIn })))
const ClerkUserButton = lazy(() =>
  import('./auth-clerk').then((module) => ({ default: module.ClerkUserButton })),
)

const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY

const demoAuth: AuthContextValue = {
  enabled: false,
  isLoaded: true,
  isSignedIn: true,
  userId: 'demo-user',
  displayName: 'Peserta Demo',
  email: 'peserta@hamza.test',
  role: 'user',
  setRole: () => undefined,
  tier: 'free',
  setTier: () => undefined,
  getToken: async () => null,
  signOut: async () => undefined,
}

function AuthLoading() {
  return (
    <main className="grid min-h-dvh place-items-center bg-[#F8FAFC] text-sm font-semibold text-slate-600">
      Memuat sesi…
    </main>
  )
}

export function AppAuthProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<UserRole>(() => {
    return (localStorage.getItem('hamza_demo_role') as UserRole) || 'user'
  })

  const [tier, setTierState] = useState<UserTier>(() => {
    const stored = localStorage.getItem('hamza_demo_tier')
    return stored === 'vip' || stored === 'vip_plus' ? stored : 'free'
  })

  const setRole = useCallback((newRole: UserRole) => {
    setRoleState(newRole)
    localStorage.setItem('hamza_demo_role', newRole)
  }, [])

  const setTier = useCallback((newTier: UserTier) => {
    setTierState(newTier)
    localStorage.setItem('hamza_demo_tier', newTier)
  }, [])

  if (!cloudEnabled || !clerkPublishableKey) {
    return <AuthContext.Provider value={{ ...demoAuth, role, setRole, tier, setTier }}>{children}</AuthContext.Provider>
  }

  return (
    <Suspense fallback={<AuthLoading />}>
      <ClerkAuthProvider publishableKey={clerkPublishableKey} tier={tier} setTier={setTier}>
        {children}
      </ClerkAuthProvider>
    </Suspense>
  )
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const auth = useAppAuth()
  if (!cloudEnabled) return <>{children}</>
  if (!auth.isLoaded) return <AuthLoading />
  if (!auth.isSignedIn) {
    return (
      <main className="min-h-dvh bg-[#F8FAFC] px-5 py-8 sm:px-8 sm:py-12">
        <div className="mx-auto grid min-h-[calc(100dvh-4rem)] max-w-6xl items-center gap-10 lg:grid-cols-[1fr_430px]">
          <section className="hidden rounded-[28px] bg-[#006C35] p-10 text-white shadow-[0_18px_45px_rgba(0,108,53,0.18)] lg:block">
            <div className="grid size-12 place-items-center rounded-2xl bg-white text-xl font-bold text-[#006C35]" dir="rtl">ه</div>
            <p className="mt-10 text-sm font-bold text-emerald-100">Hamza Test · Simulation</p>
            <h1 className="mt-3 max-w-md text-4xl font-bold leading-tight">Latihan lebih terarah, hasil lebih terukur.</h1>
            <p className="mt-5 max-w-md leading-7 text-emerald-50/85">Masuk untuk menyimpan sesi ujian, melihat riwayat, dan melanjutkan latihan dari perangkat mana pun.</p>
          </section>
          <section className="rounded-[28px] bg-white p-5 shadow-[0_12px_35px_rgba(15,23,42,0.07)] sm:p-8">
            <div className="mb-6 text-center lg:hidden">
              <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#006C35] text-xl font-bold text-white" dir="rtl">ه</div>
              <p className="mt-3 text-sm font-bold text-[#006C35]">Hamza Test · Simulation</p>
            </div>
            <Suspense fallback={<p className="text-center text-sm font-semibold text-slate-600">Memuat sesi…</p>}>
              <ClerkSignIn />
            </Suspense>
          </section>
        </div>
      </main>
    )
  }
  return <>{children}</>
}

export function AccountMenu() {
  const auth = useAppAuth()
  return (
    <div className="flex items-center gap-2.5">
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
          auth.role === 'admin'
            ? 'bg-amber-100 text-amber-900 border border-amber-300 shadow-sm'
            : 'bg-[#E6F0EB] text-[#006C35]'
        }`}
      >
        <span className={`size-2 rounded-full ${auth.role === 'admin' ? 'bg-amber-600' : 'bg-[#006C35]'}`} />
        {auth.role === 'admin' ? 'Admin' : 'Peserta'}
      </span>
      {auth.role === 'user' && <TierBadge tier={auth.tier} />}
      {auth.enabled ? (
        <Suspense fallback={null}>
          <ClerkUserButton />
        </Suspense>
      ) : auth.role === 'user' && (
        <label className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
          Mode demo
          <select
            aria-label="Tier demo"
            value={auth.tier}
            onChange={(event) => {
              const next = event.target.value
              if (next === 'free' || next === 'vip' || next === 'vip_plus') auth.setTier(next)
            }}
            className="min-h-11 rounded-md border border-slate-200 bg-white px-1.5 text-[11px] font-bold text-slate-700 hover:border-[#C5A059] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059]"
          >
            <option value="free">Gratis</option>
            <option value="vip">VIP</option>
            <option value="vip_plus">VIP+</option>
          </select>
        </label>
      )}
    </div>
  )
}
