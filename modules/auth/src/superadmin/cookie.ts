import { createHmac, timingSafeEqual } from "node:crypto"

export const SUPERADMIN_COOKIE_NAME = "sa_session"
/** Previous cookie name; still accepted on read for one release. */
export const LEGACY_SUPERADMIN_COOKIE_NAME = "starboard_admin"

export type SuperadminCookiePayload = {
  v: 1
  kind: "admin"
  exp: number
  activeOrganizationId: string | null
  impersonateUserId: string | null
  impersonateMemberId: string | null
  /** Acting superadmin email (BA user or break-glass). Optional for older cookies. */
  actorEmail?: string | null
}

const TTL_MS = 1000 * 60 * 60 * 12 // 12h

function b64url(data: Buffer | string): string {
  const buf = typeof data === "string" ? Buffer.from(data, "utf8") : data
  return buf.toString("base64url")
}

function fromB64url(value: string): Buffer {
  return Buffer.from(value, "base64url")
}

function sign(body: string, secret: string): string {
  return createHmac("sha256", secret).update(body).digest("base64url")
}

function equalStrings(a: string, b: string): boolean {
  const ba = Buffer.from(a)
  const bb = Buffer.from(b)
  if (ba.length !== bb.length) {
    timingSafeEqual(ba, ba)
    return false
  }
  return timingSafeEqual(ba, bb)
}

export function createSuperadminPayload(
  partial?: Partial<
    Pick<
      SuperadminCookiePayload,
      | "activeOrganizationId"
      | "impersonateUserId"
      | "impersonateMemberId"
      | "actorEmail"
    >
  >
): SuperadminCookiePayload {
  return {
    v: 1,
    kind: "admin",
    exp: Date.now() + TTL_MS,
    activeOrganizationId: partial?.activeOrganizationId ?? null,
    impersonateUserId: partial?.impersonateUserId ?? null,
    impersonateMemberId: partial?.impersonateMemberId ?? null,
    actorEmail: partial?.actorEmail ?? null,
  }
}

export function sealSuperadminPayload(
  payload: SuperadminCookiePayload,
  secret: string
): string {
  const body = b64url(JSON.stringify(payload))
  const sig = sign(body, secret)
  return `${body}.${sig}`
}

export function unsealSuperadminPayload(
  token: string,
  secret: string
): SuperadminCookiePayload | null {
  const [body, sig] = token.split(".")
  if (!body || !sig) return null
  const expected = sign(body, secret)
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null

  try {
    const parsed = JSON.parse(
      fromB64url(body).toString("utf8")
    ) as SuperadminCookiePayload & { kind?: string }
    if (parsed?.v !== 1) return null
    // Accept legacy kind "sa" from pre-rename cookies.
    if (parsed.kind !== "admin" && parsed.kind !== "sa") return null
    if (typeof parsed.exp !== "number" || parsed.exp < Date.now()) return null
    return { ...parsed, kind: "admin" }
  } catch {
    return null
  }
}

function cookieValue(parts: string[], name: string): string | null {
  const match = parts.find((p) => p.startsWith(`${name}=`))
  if (!match) return null
  const value = match.slice(name.length + 1)
  return value || null
}

export function readSuperadminCookie(
  cookieHeader: string | null,
  secret: string
): SuperadminCookiePayload | null {
  if (!cookieHeader) return null
  const parts = cookieHeader.split(";").map((p) => p.trim())
  const value =
    cookieValue(parts, SUPERADMIN_COOKIE_NAME) ??
    cookieValue(parts, LEGACY_SUPERADMIN_COOKIE_NAME)
  if (!value) return null
  return unsealSuperadminPayload(decodeURIComponent(value), secret)
}

function serializeCookie(
  name: string,
  sealed: string | null,
  secure: boolean
): string {
  if (!sealed) {
    return `${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${
      secure ? "; Secure" : ""
    }`
  }
  const maxAge = Math.floor(TTL_MS / 1000)
  return `${name}=${encodeURIComponent(sealed)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${
    secure ? "; Secure" : ""
  }`
}

export function buildSuperadminSetCookie(
  sealed: string | null,
  options?: { secure?: boolean }
): string {
  const secure = options?.secure ?? false
  return serializeCookie(SUPERADMIN_COOKIE_NAME, sealed, secure)
}

/** Clear current and legacy elevated cookies. */
export function buildSuperadminClearCookies(options?: {
  secure?: boolean
}): string[] {
  const secure = options?.secure ?? false
  return [
    serializeCookie(SUPERADMIN_COOKIE_NAME, null, secure),
    serializeCookie(LEGACY_SUPERADMIN_COOKIE_NAME, null, secure),
  ]
}

/** Write `sa_session` and drop the legacy cookie name. */
export function buildSuperadminSessionCookies(
  sealed: string,
  options?: { secure?: boolean }
): string[] {
  const secure = options?.secure ?? false
  return [
    serializeCookie(SUPERADMIN_COOKIE_NAME, sealed, secure),
    serializeCookie(LEGACY_SUPERADMIN_COOKIE_NAME, null, secure),
  ]
}

export function credentialsMatch(input: {
  email: string
  password: string
  expectedEmail: string
  expectedPassword: string
}): boolean {
  const emailOk = equalStrings(
    input.email.trim().toLowerCase(),
    input.expectedEmail.trim().toLowerCase()
  )
  const passwordOk = equalStrings(input.password, input.expectedPassword)
  return emailOk && passwordOk
}

export function parseCookieHeader(headers: Headers): string | null {
  return headers.get("cookie")
}
