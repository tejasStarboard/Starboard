const DIACRITICS = /[\u0300-\u036f]/g

/** ASCII-fold and collapse whitespace for search / alias keys. */
export function toAsciiName(value: string): string {
  return value
    .normalize("NFD")
    .replace(DIACRITICS, "")
    .replace(/\s+/g, " ")
    .trim()
}

/** Lowercase ASCII key used for alias / learned-mapping lookup. */
export function normalizeAliasKey(value: string): string {
  return toAsciiName(value).toLowerCase()
}

/** Uppercase UN/LOCODE or IATA-shaped token; strips spaces and separators. */
export function normalizeCode(value: string): string {
  return value.replace(/[\s\-_/]/g, "").toUpperCase()
}

export function looksLikeUnlocode(value: string): boolean {
  return /^[A-Z]{2}[A-Z0-9]{3}$/.test(normalizeCode(value))
}

export function looksLikeIata(value: string): boolean {
  return /^[A-Z]{3}$/.test(normalizeCode(value))
}
