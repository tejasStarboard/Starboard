import type { LocationHit, ResolveCandidate } from "./types"
import {
  looksLikeIata,
  looksLikeUnlocode,
  normalizeAliasKey,
  normalizeCode,
} from "./normalize"
import { scoreLocationHit } from "./score"

export type ResolveInput = {
  text: string
  countryHint?: string | null
  preferKinds?: string[]
  /** Preloaded shortlist from DB (codes, aliases, names). */
  candidates: LocationHit[]
}

/**
 * Pure resolve over a shortlist. DB / learned mappings feed `candidates`.
 */
export function resolveLocation(input: ResolveInput): ResolveCandidate[] {
  const text = input.text.trim()
  if (!text || input.candidates.length === 0) return []

  const code = normalizeCode(text)
  const key = normalizeAliasKey(text)
  const out: ResolveCandidate[] = []

  for (const location of input.candidates) {
    let reason: ResolveCandidate["reason"] | null = null
    let score = scoreLocationHit(location, {
      q: text,
      preferKinds: input.preferKinds,
    })

    if (looksLikeUnlocode(text) && location.code === code) {
      reason = "code"
      score += 200
    } else if (looksLikeIata(text) && location.iataCode === code) {
      reason = "iata"
      score += 180
    } else if (normalizeAliasKey(location.nameAscii) === key) {
      reason = "name"
    } else if (score >= 150) {
      reason = "alias"
    }

    if (input.countryHint) {
      const cc = input.countryHint.toUpperCase()
      if (location.countryCode === cc) score += 50
      else score -= 80
    }

    if (reason) {
      out.push({ location, reason, score })
    }
  }

  return out.sort((a, b) => b.score - a.score)
}
