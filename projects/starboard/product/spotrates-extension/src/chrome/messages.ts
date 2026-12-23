import { isCarrierId, type CarrierId } from "@/carriers/catalog"
import type { CarrierLoginSnapshot } from "@/carriers/login/types"
import { isFclRateQuery } from "@/rates/fcl/validate"
import type { FclRateQuery, FclRateSearchResult } from "@/rates/fcl/types"

export type PageContext = {
  carrierId: CarrierId | null
  href: string
  title: string
}

export type ExtensionMessage =
  | { type: "PING" }
  | { type: "GET_ACTIVE_PAGE_CONTEXT" }
  | { type: "GET_CARRIER_LOGINS" }
  | { type: "OPEN_CARRIER_PORTAL"; carrierId: CarrierId }
  | { type: "REVOKE_CARRIER_SESSION"; carrierId: CarrierId }
  | {
      type: "SEARCH_FCL_RATES"
      carrierId: CarrierId
      originCode: string
      destinationCode: string
      containers: FclRateQuery["containers"]
      weekOffset: number
      etd: string
      /** How old an earlier answer may be; none is reused when left out. */
      since?: number
    }
  /** Asks the quote's page to switch spot rates on and search from `etd`. */
  | { type: "ENABLE_QUOTE_SPOT"; quoteId: string; etd: string }

export type PageRateSearchMessage = {
  type: "SEARCH_FCL_RATES_PAGE"
  query: FclRateQuery
}

export type ExtensionResponse =
  | { ok: true; page: PageContext | null }
  | { ok: true; logins: Partial<Record<CarrierId, CarrierLoginSnapshot>> }
  | { ok: true; rates: FclRateSearchResult }
  | { ok: true }
  | { ok: false; error: string }

export function isExtensionMessage(value: unknown): value is ExtensionMessage {
  if (!value || typeof value !== "object" || !("type" in value)) {
    return false
  }

  const message = value as {
    type: unknown
    carrierId?: unknown
    originCode?: unknown
    destinationCode?: unknown
    containers?: unknown
    weekOffset?: unknown
    etd?: unknown
    since?: unknown
    quoteId?: unknown
  }
  if (message.type === "ENABLE_QUOTE_SPOT") {
    return (
      typeof message.quoteId === "string" && typeof message.etd === "string"
    )
  }

  if (
    message.type === "PING" ||
    message.type === "GET_ACTIVE_PAGE_CONTEXT" ||
    message.type === "GET_CARRIER_LOGINS"
  ) {
    return true
  }

  if (
    message.type === "OPEN_CARRIER_PORTAL" ||
    message.type === "REVOKE_CARRIER_SESSION"
  ) {
    return isCarrierId(message.carrierId)
  }

  if (message.type === "SEARCH_FCL_RATES") {
    return (
      isCarrierId(message.carrierId) &&
      typeof message.originCode === "string" &&
      typeof message.destinationCode === "string" &&
      typeof message.weekOffset === "number" &&
      typeof message.etd === "string" &&
      (message.since === undefined || typeof message.since === "number") &&
      isFclRateQuery({
        origin: {
          code: message.originCode,
          name: message.originCode,
          countryCode: "XX",
        },
        destination: {
          code: message.destinationCode,
          name: message.destinationCode,
          countryCode: "XX",
        },
        containers: message.containers,
        commodityId: "002001",
        weekOffset: message.weekOffset,
        etd: message.etd,
      })
    )
  }

  return false
}

export function isPageRateSearchMessage(
  value: unknown
): value is PageRateSearchMessage {
  if (!value || typeof value !== "object") {
    return false
  }
  const message = value as { type?: unknown; query?: unknown }
  return (
    message.type === "SEARCH_FCL_RATES_PAGE" && isFclRateQuery(message.query)
  )
}
