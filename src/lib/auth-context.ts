import { createContext, useContext } from 'react'
import type { UserTier } from '../types'

export type UserRole = 'user' | 'admin'

export type AuthContextValue = {
  enabled: boolean
  isLoaded: boolean
  isSignedIn: boolean
  userId: string | null
  displayName: string
  email?: string
  role: UserRole
  setRole: (role: UserRole) => void
  tier: UserTier
  setTier: (tier: UserTier) => void
  getToken: () => Promise<string | null>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAppAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAppAuth must be used inside AppAuthProvider')
  return value
}
