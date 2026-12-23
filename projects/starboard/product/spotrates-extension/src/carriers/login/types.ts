import type { CarrierId } from "@/carriers/catalog"

export type CarrierLoginSnapshot = {
  signedIn: boolean
  lastLoginAt: string | null
}

export type CarrierLoginExtension<TId extends CarrierId = CarrierId> = {
  id: TId
  logoutUrl: string | null
  readLoginFromPage: () => CarrierLoginSnapshot
  checkSessionFromPage?: () => Promise<CarrierLoginSnapshot>
  signOutFromPage?: () => Promise<void>
  clearLoginFromPage: () => void
  isSignedInFromCookies: (cookies: chrome.cookies.Cookie[]) => boolean
}

export function defineCarrierLoginExtension<TId extends CarrierId>(
  extension: CarrierLoginExtension<TId>
): CarrierLoginExtension<TId> {
  return extension
}

export function isCarrierLoginSnapshot(
  value: unknown
): value is CarrierLoginSnapshot {
  if (!value || typeof value !== "object") {
    return false
  }

  const snapshot = value as { signedIn?: unknown; lastLoginAt?: unknown }
  return (
    typeof snapshot.signedIn === "boolean" &&
    (snapshot.lastLoginAt === null || typeof snapshot.lastLoginAt === "string")
  )
}

export const SIGNED_OUT_LOGIN: CarrierLoginSnapshot = {
  signedIn: false,
  lastLoginAt: null,
}
