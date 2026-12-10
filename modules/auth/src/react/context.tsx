import { createContext, useContext, useMemo, type ReactNode } from "react"

import type { AuthContextValue, AuthSession } from "./types"

export const AuthContext = createContext<AuthContextValue | null>(null)

export type AuthProviderProps = {
  children: ReactNode
  /** Host wires Better Auth (or any adapter) into this session surface. */
  session: AuthSession | null
  isPending?: boolean
  error?: string | null
  signInEmail: AuthContextValue["signInEmail"]
  signUpEmail: AuthContextValue["signUpEmail"]
  signOut: AuthContextValue["signOut"]
  refresh: AuthContextValue["refresh"]
}

/** Presentational provider; prefer `HostAuthProvider` for Better Auth wiring. */
export function AuthProvider({
  children,
  session,
  isPending = false,
  error = null,
  signInEmail,
  signUpEmail,
  signOut,
  refresh,
}: AuthProviderProps) {
  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isPending,
      error,
      signInEmail,
      signUpEmail,
      signOut,
      refresh,
    }),
    [session, isPending, error, signInEmail, signUpEmail, signOut, refresh]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider")
  }
  return ctx
}

export function useSession() {
  const { session, isPending } = useAuth()
  return { session, isPending }
}
