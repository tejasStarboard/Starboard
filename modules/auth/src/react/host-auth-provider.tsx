import { useCallback, useEffect, useState, type ReactNode } from "react"

import { authClient } from "./browser-client"
import { AuthProvider } from "./context"
import { PermissionsProvider } from "./permissions-context"
import type { AuthSession } from "./types"

type SessionResponse = {
  session: AuthSession | null
}

async function fetchSession(): Promise<AuthSession | null> {
  const res = await fetch("/session", { credentials: "include" })
  if (!res.ok) return null
  const body = (await res.json()) as SessionResponse
  const session = body.session
  if (!session?.user) return null
  return {
    user: session.user,
    activeOrganizationId: session.activeOrganizationId ?? null,
    memberId: session.memberId ?? null,
    isSuperAdmin: Boolean(session.isSuperAdmin),
    impersonating: Boolean(session.impersonating),
  }
}

/**
 * Session source of truth is `GET /session` (admin cookie or BA).
 * Sign-in / sign-up / sign-out still go through Better Auth HTTP paths.
 */
export function HostAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null)
  const [isPending, setIsPending] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const next = await fetchSession()
      setSession(next)
      setError(null)
    } catch (err) {
      setSession(null)
      setError(err instanceof Error ? err.message : "Session refresh failed")
    } finally {
      setIsPending(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const signInEmail = useCallback(
    async (input: { email: string; password: string }) => {
      const result = await authClient.signIn.email(input)
      if (result.error) {
        throw new Error(result.error.message ?? "Sign in failed")
      }
      await refresh()
    },
    [refresh]
  )

  const signUpEmail = useCallback(
    async (input: { email: string; password: string; name?: string }) => {
      const result = await authClient.signUp.email({
        email: input.email,
        password: input.password,
        name: input.name ?? input.email.split("@")[0] ?? "User",
      })
      if (result.error) {
        throw new Error(result.error.message ?? "Sign up failed")
      }
      await refresh()
    },
    [refresh]
  )

  const signOut = useCallback(async () => {
    try {
      await authClient.signOut()
    } catch {
      // Elevated sessions may have no BA cookie; still clear via server intercept.
      await fetch("/auth/sign-out", {
        method: "POST",
        credentials: "include",
      }).catch(() => {})
    }
    await refresh()
  }, [refresh])

  return (
    <AuthProvider
      session={session}
      isPending={isPending}
      error={error}
      signInEmail={signInEmail}
      signUpEmail={signUpEmail}
      signOut={signOut}
      refresh={refresh}
    >
      <PermissionsProvider>{children}</PermissionsProvider>
    </AuthProvider>
  )
}
