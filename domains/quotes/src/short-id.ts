/** 6-char uppercase alphanumeric short ids (e.g. ZWE6FM, 7Q8P4T). */
export const QUOTE_SHORT_ID_LENGTH = 6
export const QUOTE_SHORT_ID_ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789" as const

const SHORT_ID_RE = /^[A-Z0-9]{6}$/

export function isQuoteShortId(value: string): boolean {
  return SHORT_ID_RE.test(value)
}

/** Cryptographically random short id. Caller must retry on org-scoped collisions. */
export function generateQuoteShortId(
  randomBytes: (size: number) => Uint8Array = defaultRandomBytes
): string {
  const bytes = randomBytes(QUOTE_SHORT_ID_LENGTH)
  let out = ""
  for (let i = 0; i < QUOTE_SHORT_ID_LENGTH; i++) {
    const byte = bytes[i] ?? 0
    out += QUOTE_SHORT_ID_ALPHABET[byte % QUOTE_SHORT_ID_ALPHABET.length]!
  }
  return out
}

function defaultRandomBytes(size: number): Uint8Array {
  const bytes = new Uint8Array(size)
  crypto.getRandomValues(bytes)
  return bytes
}
