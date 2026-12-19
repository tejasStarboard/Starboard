import { createAuthClient } from "better-auth/react"

/**
 * Same-origin `/auth` (Vite → gateway) so cookies stay on localhost.
 * Shell, console, and standalone remotes share the cookie jar across ports.
 *
 * `VITE_AUTH_URL` may be relative (`/auth`); Better Auth requires an absolute URL.
 */
function resolveAuthBaseURL(): string {
  const configured = import.meta.env.VITE_AUTH_URL as string | undefined
  if (configured) {
    if (/^https?:\/\//i.test(configured)) return configured
    if (typeof window !== "undefined") {
      return new URL(configured, window.location.origin).href.replace(/\/$/, "")
    }
    const shellOrigin =
      (import.meta.env.VITE_SHELL_ORIGIN as string | undefined)?.replace(
        /\/$/,
        ""
      ) ?? "http://localhost:5100"
    return `${shellOrigin}${configured.startsWith("/") ? "" : "/"}${configured}`.replace(
      /\/$/,
      ""
    )
  }

  if (typeof window !== "undefined") {
    return `${window.location.origin}/auth`
  }
  const shellOrigin =
    (import.meta.env.VITE_SHELL_ORIGIN as string | undefined)?.replace(
      /\/$/,
      ""
    ) ?? "http://localhost:5100"
  return `${shellOrigin}/auth`
}

export const authClient = createAuthClient({
  baseURL: resolveAuthBaseURL(),
})
