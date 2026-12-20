import type { BookingFormSnapshot } from "./forms/abstract-booking-carrier-form"
import type { BookingQuoteContext } from "./booking-row"

export type BookingPartyDetails = {
  name: string
  email: string
  address: string
}

export function emptyParty(): BookingPartyDetails {
  return { name: "", email: "", address: "" }
}

function asObject(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

function asText(value: unknown): string {
  return typeof value === "string" ? value.trim() : ""
}

export function asParty(value: unknown): BookingPartyDetails {
  const row = asObject(value)
  if (!row) return emptyParty()
  return {
    name: asText(row.name),
    email: asText(row.email),
    address: asText(row.address),
  }
}

function quoteWeight(quote: BookingQuoteContext): string | null {
  const containerWeights = quote.cargoConfig.containers
    .map((item) => item.weightKg?.trim())
    .filter((item): item is string => Boolean(item))
  if (containerWeights.length === 1) return containerWeights[0] ?? null
  if (containerWeights.length > 1) {
    const total = containerWeights.reduce(
      (sum, item) => sum + (Number(item) || 0),
      0
    )
    return total > 0 ? String(total) : containerWeights.join(", ")
  }
  const cargoWeights = quote.cargoConfig.cargos
    .map((item) => item.weightKg?.trim())
    .filter((item): item is string => Boolean(item))
  if (cargoWeights.length === 1) return cargoWeights[0] ?? null
  if (cargoWeights.length > 1) {
    const total = cargoWeights.reduce(
      (sum, item) => sum + (Number(item) || 0),
      0
    )
    return total > 0 ? String(total) : cargoWeights.join(", ")
  }
  return null
}

function quoteQty(quote: BookingQuoteContext): number | null {
  if (quote.cargoConfig.containers.length > 0) {
    const total = quote.cargoConfig.containers.reduce(
      (sum, item) => sum + (item.qty ?? 0),
      0
    )
    return total > 0 ? total : null
  }
  const pieces = quote.cargoConfig.cargos.reduce(
    (sum, item) => sum + (item.pieces ?? 0),
    0
  )
  return pieces > 0 ? pieces : null
}

function quoteContainerTypes(quote: BookingQuoteContext): string[] {
  return quote.cargoConfig.containers
    .map((item) => item.containerType.trim())
    .filter(Boolean)
}

function quoteCargoDescription(quote: BookingQuoteContext): string | null {
  const notes = quote.cargoConfig.cargos
    .map((item) => item.notes?.trim())
    .filter((item): item is string => Boolean(item))
  if (notes.length > 0) return notes.join("\n")
  return quote.commodity?.trim() || null
}

/** Fill empty booking cargo fields from the won quote. */
export function seedBookingForm(
  input: Partial<BookingFormSnapshot> | undefined,
  quote: BookingQuoteContext
): Partial<BookingFormSnapshot> {
  const form = input ?? {}
  const containerTypes =
    form.containerTypes && form.containerTypes.length > 0
      ? form.containerTypes
      : quoteContainerTypes(quote)
  return {
    ...form,
    containerTypes,
    qty: form.qty ?? quoteQty(quote),
    weight: form.weight?.trim() ? form.weight : quoteWeight(quote),
    cargoDescription: form.cargoDescription?.trim()
      ? form.cargoDescription
      : quoteCargoDescription(quote),
  }
}

/** Keep quote cargo config frozen; only booking fields stay writable. */
export function freezeBookingCargo(
  input: Partial<BookingFormSnapshot>,
  current: BookingFormSnapshot,
  quote: BookingQuoteContext
): Partial<BookingFormSnapshot> {
  const seeded = seedBookingForm(current, quote)
  return {
    ...input,
    containerTypes: seeded.containerTypes ?? current.containerTypes,
    qty: seeded.qty ?? current.qty,
  }
}
