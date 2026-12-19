const STARBOARD_SHELL_ORIGIN = "http://localhost:5100"
const PATHOLOGY_SHELL_ORIGIN = "http://localhost:5120"

const SHELL_PORTS = new Set(["5100", "5108", "5120"])

function configuredShellOrigin(): string | undefined {
  const value = import.meta.env.VITE_SHELL_ORIGIN as string | undefined
  const trimmed = value?.trim().replace(/\/$/, "")
  return trimmed || undefined
}

function fallbackShellOrigin(port: string): string {
  if (port === "5120" || port === "5124") return PATHOLOGY_SHELL_ORIGIN
  return STARBOARD_SHELL_ORIGIN
}

/** Login / select-org live on the product shell, not on Starboard by default. */
export function shellHref(path: "/login" | "/select-org"): string {
  if (typeof window === "undefined") return path

  const configured = configuredShellOrigin()
  if (configured) {
    return window.location.origin === configured ? path : `${configured}${path}`
  }

  if (SHELL_PORTS.has(window.location.port)) return path
  return `${fallbackShellOrigin(window.location.port)}${path}`
}
