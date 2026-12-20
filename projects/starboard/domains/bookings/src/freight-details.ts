import type { PackDetails } from "@workspace/quotes-kernel"

import { asParty } from "./booking-form"
import type { BookingFormSnapshot } from "./forms/abstract-booking-carrier-form"

function asText(value: unknown): string {
  return typeof value === "string" ? value.trim() : ""
}

function asNullableText(value: unknown): string | null {
  const text = asText(value)
  return text || null
}

export function asForm(value: unknown): BookingFormSnapshot {
  const row = (value ?? {}) as Partial<BookingFormSnapshot>
  return {
    containerTypes: Array.isArray(row.containerTypes) ? row.containerTypes : [],
    weight: row.weight ?? null,
    qty: typeof row.qty === "number" ? row.qty : null,
    extras: row.extras ?? {},
    cargoDescription: asNullableText(row.cargoDescription),
    additionalServices: asNullableText(row.additionalServices),
    bookingParty: asParty(row.bookingParty),
    shipper: asParty(row.shipper),
  }
}

export function freightDetails(input: {
  mode: string
  carrierSlug: string
  form: BookingFormSnapshot
  externalBookingId?: string
  externalQuoteId?: string
}): PackDetails {
  return {
    mode: input.mode,
    carrierSlug: input.carrierSlug,
    form: input.form,
    externalBookingId: asText(input.externalBookingId),
    externalQuoteId: asText(input.externalQuoteId),
  }
}

export function freightView(details: PackDetails): {
  mode: string
  carrierSlug: string
  form: BookingFormSnapshot
  externalBookingId: string
  externalQuoteId: string
} {
  const mode = typeof details.mode === "string" ? details.mode : ""
  const carrierSlug =
    typeof details.carrierSlug === "string" ? details.carrierSlug : ""
  return {
    mode,
    carrierSlug,
    form: asForm(details.form),
    externalBookingId: asText(details.externalBookingId),
    externalQuoteId: asText(details.externalQuoteId),
  }
}
