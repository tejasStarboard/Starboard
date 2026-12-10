import { createHmac, timingSafeEqual } from "node:crypto"

export const OPS_COOKIE_NAME = "starboard_ops"

export type OpsCookiePayload = {
  v: 1
  kind: "sa"
  exp: number
  activeOrganizationId: string | null
  impersonateUserId: string | null
  impersonateMemberId: string | null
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
    // Still run a compare to reduce timing skew on length mismatch.
    timingSafeEqual(ba, ba)
    return false
  }
  return timingSafeEqual(ba, bb)
}

export function createOpsPayload(
  partial?: Partial<
    Pick<
      OpsCookiePayload,
      "activeOrganizationId" | "impersonateUserId" | "impersonateMemberId"
    >
  >
): OpsCookiePayload {
  return {
    v: 1,
    kind: "sa",
    exp: Date.now() + TTL_MS,
    activeOrganizationId: partial?.activeOrganizationId ?? null,
    impersonateUserId: partial?.impersonateUserId ?? null,
    impersonateMemberId: partial?.impersonateMemberId ?? null,
  }
}

export function sealOpsPayload(
  payload: OpsCookiePayload,
  secret: string
): string {
  const body = b64url(JSON.stringify(payload))
  const sig = sign(body, secret)
  return `${body}.${sig}`
}

export function unsealOpsPayload(
  token: string,
  secret: string
): OpsCookiePayload | null {
  const [body, sig] = token.split(".")
  if (!body || !sig) return null
  const expected = sign(body, secret)
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null

  try {
    const parsed = JSON.parse(fromB64url(body).toString("utf8")) as OpsCookiePayload
    if (parsed?.v !== 1 || parsed.kind !== "sa") return null
    if (typeof parsed.exp !== "number" || parsed.exp < Date.now()) return null
    return parsed
  } catch {
    return null
  }
}

export function readOpsCookie(
  cookieHeader: string | null,
  secret: string
): OpsCookiePayload | null {
  if (!cookieHeader) return null
  const parts = cookieHeader.split(";").map((p) => p.trim())
  const match = parts.find((p) => p.startsWith(`${OPS_COOKIE_NAME}=`))
  if (!match) return null
  const value = match.slice(OPS_COOKIE_NAME.length + 1)
  if (!value) return null
  return unsealOpsPayload(decodeURIComponent(value), secret)
}

export function buildOpsSetCookie(
  sealed: string | null,
  options?: { secure?: boolean }
): string {
  const secure = options?.secure ?? false
  if (!sealed) {
    return `${OPS_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${
      secure ? "; Secure" : ""
    }`
  }
  const maxAge = Math.floor(TTL_MS / 1000)
  return `${OPS_COOKIE_NAME}=${encodeURIComponent(sealed)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${
    secure ? "; Secure" : ""
  }`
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
