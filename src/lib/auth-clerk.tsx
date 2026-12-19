// Clerk-dependent auth UI. This module is loaded lazily and only in the
// production cloud runtime (see auth.tsx): local development and the demo
// runtime never download @clerk/react.
import { ClerkProvider, SignIn, UserButton, useAuth, useClerk, useUser } from '@clerk/react'
import { useEffect, type ReactNode } from 'react'
import { AuthContext, type AuthContextValue, type UserRole } from './auth-context'
import { posthog } from './posthog'
import type { UserTier } from '../types'

export function ClerkAuthProvider({
  publishableKey,
  tier,
  setTier,
  children,
}: {
  publishableKey: string
  tier: UserTier
  setTier: (tier: UserTier) => void
  children: ReactNode
}) {
  return (
    <ClerkProvider publishableKey={publishableKey} afterSignOutUrl="/">
      <ClerkAuthBridge tier={tier} setTier={setTier}>
        {children}
      </ClerkAuthBridge>
    </ClerkProvider>
  )
}

function ClerkAuthBridge({
  children,
  tier,
  setTier,
}: {
  children: ReactNode
  tier: UserTier
  setTier: (tier: UserTier) => void
}) {
  const { getToken, isLoaded, isSignedIn, userId } = useAuth()
  const { user } = useUser()
  const { signOut } = useClerk()

  // Cloud authorization is controlled exclusively by Clerk public metadata.
  // Never trust unsafe metadata or the demo role stored in localStorage here.
  const detectedRole: UserRole = user?.publicMetadata?.role === 'admin' ? 'admin' : 'user'

  useEffect(() => {
    if (isLoaded && isSignedIn && userId) {
      const properties: Record<string, string> = {}
      if (user?.fullName) properties.name = user.fullName
      if (user?.primaryEmailAddress?.emailAddress) properties.email = user.primaryEmailAddress.emailAddress
      posthog.identify(userId, properties)
    }
  }, [isLoaded, isSignedIn, userId, user?.fullName, user?.primaryEmailAddress?.emailAddress])

  const wrappedSignOut = async () => {
    posthog.reset()
    await signOut()
  }

  const value: AuthContextValue = {
    enabled: true,
    isLoaded,
    isSignedIn: Boolean(isSignedIn),
    userId: userId ?? null,
    displayName: user?.fullName ?? user?.primaryEmailAddress?.emailAddress ?? 'Peserta',
    email: user?.primaryEmailAddress?.emailAddress,
    role: detectedRole,
    setRole: () => undefined,
    tier,
    setTier,
    getToken: () => getToken({ template: 'supabase' }),
    signOut: wrappedSignOut,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function ClerkSignIn() {
  return (
    <SignIn
      routing="hash"
      appearance={{
        variables: {
          colorPrimary: '#006C35',
          colorBackground: '#FFFFFF',
          borderRadius: '0.9rem',
          fontFamily: 'Arial, Helvetica, sans-serif',
        },
      }}
    />
  )
}

export function ClerkUserButton() {
  return <UserButton userProfileMode="modal" />
}
