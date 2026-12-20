import { asPackDetails } from "@workspace/bookings-kernel"
import type { JsonObject } from "@workspace/module-kit"
import type { PackDetails } from "@workspace/quotes"

export function asDetails(value: unknown): PackDetails {
  return asPackDetails(value)
}

export function asJson(value: PackDetails): JsonObject {
  return JSON.parse(JSON.stringify(value)) as JsonObject
}
