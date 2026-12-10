import { createAuthClient } from "better-auth/react"

/**
 * Same-origin `/auth` (Vite → gateway) so cookies stay on localhost.
 * Shell and standalone remotes share the cookie jar across ports.
 */
export const authClient = createAuthClient({
  baseURL:
    import.meta.env.VITE_AUTH_URL ??
    (typeof window !== "undefined"
      ? `${window.location.origin}/auth`
      : "http://localhost:5100/auth"),
})
