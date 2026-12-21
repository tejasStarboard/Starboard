import {
  companyServesService,
  type FreightCapability,
  type FreightCapabilityService,
} from "./capabilities"
import { readFreightAccountDetails } from "./details-read"

export type LaneEndpoint = {
  value: string
  code: string | null
  name: string | null
  countryCode: string | null
}

export type LaneMatchQuery = {
  service: FreightCapabilityService
  mode?: string | null
  origin: LaneEndpoint
  destination: LaneEndpoint
}

export function endpointFromValue(
  value: string | null | undefined
): LaneEndpoint {
  const raw = value?.trim() ?? ""
  return {
    value: raw,
    code: raw || null,
    name: raw || null,
    countryCode: null,
  }
}

export function vendorMatchesLane(
  details: unknown,
  query: LaneMatchQuery
): boolean {
  const account = readFreightAccountDetails(details)
  if (!companyServesService(account.roles, query.service)) return false
  if (account.capabilities.length === 0) return true

  const rows = account.capabilities.filter(
    (capability) => capability.service === query.service
  )
  if (rows.length === 0) return true
  return rows.some((capability) => capabilityFits(capability, query))
}

export function carrierServesMode(
  details: unknown,
  mode: string | null
): boolean {
  const account = readFreightAccountDetails(details)
  if (!companyServesService(account.roles, "carriage")) return false
  if (!mode?.trim()) return true
  const carriage = account.capabilities.filter(
    (capability) => capability.service === "carriage"
  )
  if (carriage.length === 0) return true
  return carriage.some(
    (capability) => !capability.mode || capability.mode === mode
  )
}

function capabilityFits(
  capability: FreightCapability,
  query: LaneMatchQuery
): boolean {
  if (
    query.service === "carriage" &&
    query.mode?.trim() &&
    capability.mode &&
    capability.mode !== query.mode
  ) {
    return false
  }
  if (capability.scopes.length === 0) return true
  if (query.service === "origin") {
    return endpointMatchesScopes(query.origin, capability.scopes)
  }
  if (query.service === "destination") {
    return endpointMatchesScopes(query.destination, capability.scopes)
  }
  return (
    endpointMatchesScopes(query.origin, capability.scopes) &&
    endpointMatchesScopes(query.destination, capability.scopes)
  )
}

function endpointMatchesScopes(
  endpoint: LaneEndpoint,
  scopes: FreightCapability["scopes"]
): boolean {
  return scopes.some((scope) => {
    const wanted = scope.value.trim().toUpperCase()
    if (!wanted) return false
    if (scope.kind === "country") {
      return (endpoint.countryCode ?? "").toUpperCase() === wanted
    }
    const candidates = [endpoint.code, endpoint.name, endpoint.value]
      .filter((item): item is string => Boolean(item?.trim()))
      .map((item) => item.trim().toUpperCase())
    return candidates.includes(wanted)
  })
}
