export type Spelling = {
  text: string
  /** Words were dropped, so a match may be a different place. */
  loose: boolean
}

export const MAX_SPELLINGS = 6

/** Endings the port list adds that carriers leave out. */
const PORT_SUFFIX = /\s+(international\s+apt|intl\s+apt|apt|pt)$/i

/** Too vague to stand for a city on their own. */
const VAGUE = new Set([
  "bandar",
  "city",
  "east",
  "fort",
  "kuala",
  "long",
  "north",
  "port",
  "porto",
  "puerto",
  "saint",
  "santa",
  "santo",
  "south",
  "tanjung",
  "west",
])

export function withoutAccents(value: string): string {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "")
}

export function cleanName(value: string): string {
  return withoutAccents(value).replace(PORT_SUFFIX, "").trim()
}

/** For comparing two names, never for searching. */
export function nameKey(value: string): string {
  return cleanName(value)
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, " ")
    .trim()
}

/** Ways to ask a carrier for a port, best first. */
export function spellings(name: string): Spelling[] {
  const found: Spelling[] = []
  const add = (raw: string, loose = false) => {
    const text = raw.replace(/\s+/g, " ").trim()
    if (text.length < 3) return
    if (loose && (text.length < 4 || VAGUE.has(nameKey(text)))) return
    if (found.some((item) => item.text.toLowerCase() === text.toLowerCase())) {
      return
    }
    found.push({ text, loose })
  }

  add(name)
  const clean = cleanName(name)
  add(clean)

  // "A (B)" and "A/B" name the same port twice.
  const parts = clean
    .split(/[()/]/)
    .map((part) => cleanName(part))
    .filter(Boolean)
  for (const part of parts) add(part)

  const words = (parts[0] ?? clean).split(" ")
  for (let count = words.length - 1; count > 0; count -= 1) {
    add(words.slice(0, count).join(" "), true)
  }

  // Carriers search by the start of a name, so "Antwerp" finds "Antwerpen".
  if (!clean.includes(" ") && clean.length >= 7) {
    add(clean.slice(0, -2))
  }

  return found.slice(0, MAX_SPELLINGS)
}
