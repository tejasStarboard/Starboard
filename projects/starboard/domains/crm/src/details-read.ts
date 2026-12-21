import { asPackDetails } from "@workspace/crm-kernel"
import {
  COMPANY_TYPES,
  FREIGHT_LANE_MODES,
  type CompanyType,
} from "@workspace/quotes"

import {
  FREIGHT_CAPABILITY_SCOPE_KINDS,
  isFreightCapabilityService,
  type FreightCapability,
  type FreightCapabilityScope,
} from "./capabilities"
import {
  emptyFreightAccountDetails,
  emptyFreightContactDetails,
  emptyFreightRateRequestDetails,
  type FreightAccountDetails,
  type FreightContactDetails,
  type FreightRateCharge,
  type FreightRateRequestDetails,
} from "./details"

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null
}

function companyType(value: unknown): CompanyType | null {
  if (typeof value !== "string") return null
  return COMPANY_TYPES.some((item) => item.value === value)
    ? (value as CompanyType)
    : null
}

function readScope(value: unknown): FreightCapabilityScope | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null
  }
  const row = value as Record<string, unknown>
  const kind = text(row.kind)
  const scopeValue = text(row.value)
  if (
    !kind ||
    !scopeValue ||
    !(FREIGHT_CAPABILITY_SCOPE_KINDS as readonly string[]).includes(kind)
  ) {
    return null
  }
  return {
    kind: kind as FreightCapabilityScope["kind"],
    value: scopeValue,
  }
}

function readCapability(value: unknown): FreightCapability | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null
  }
  const row = value as Record<string, unknown>
  const service = text(row.service)
  if (!isFreightCapabilityService(service)) return null
  const mode = text(row.mode)
  const scopes = Array.isArray(row.scopes)
    ? row.scopes
        .map(readScope)
        .filter((scope): scope is FreightCapabilityScope => scope != null)
    : []
  return {
    service,
    mode:
      mode && (FREIGHT_LANE_MODES as readonly string[]).includes(mode)
        ? mode
        : null,
    scopes,
  }
}

export function readFreightAccountDetails(
  value: unknown
): FreightAccountDetails {
  const details = asPackDetails(value)
  const roles = Array.isArray(details.roles)
    ? details.roles
        .map(companyType)
        .filter((role): role is CompanyType => role != null)
    : []
  const capabilities = Array.isArray(details.capabilities)
    ? details.capabilities
        .map(readCapability)
        .filter((item): item is FreightCapability => item != null)
    : []
  return {
    ...emptyFreightAccountDetails(),
    roles: roles.length > 0 ? roles : ["customer"],
    website: text(details.website),
    phone: text(details.phone),
    billingAddress: text(details.billingAddress),
    capabilities,
  }
}

export function readFreightContactDetails(
  value: unknown
): FreightContactDetails {
  const details = asPackDetails(value)
  return {
    ...emptyFreightContactDetails(),
    title: text(details.title),
  }
}

function readCharge(value: unknown): FreightRateCharge | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null
  }
  const row = value as Record<string, unknown>
  const name = text(row.name)
  const buyAmount = text(row.buyAmount)
  if (!name || !buyAmount) return null
  return {
    name,
    kind: text(row.kind) ?? "freight",
    buyAmount,
    currency: text(row.currency) ?? "USD",
    quantity: text(row.quantity) ?? "1",
    unit: text(row.unit),
    calcMethod: text(row.calcMethod) ?? "flat",
    isBaseFreight: row.isBaseFreight === true,
  }
}

export function readFreightRateRequestDetails(
  value: unknown
): FreightRateRequestDetails {
  const details = asPackDetails(value)
  const charges = Array.isArray(details.charges)
    ? details.charges
        .map(readCharge)
        .filter((charge): charge is FreightRateCharge => charge != null)
    : []
  const service = text(details.service)
  return {
    ...emptyFreightRateRequestDetails(),
    origin: text(details.origin),
    destination: text(details.destination),
    mode: text(details.mode) ?? "fcl",
    equipment: text(details.equipment),
    currency: text(details.currency) ?? "USD",
    buyAmount: text(details.buyAmount),
    validFrom: text(details.validFrom),
    validTo: text(details.validTo),
    vendorNameSnapshot: text(details.vendorNameSnapshot),
    laneKey: text(details.laneKey),
    service: isFreightCapabilityService(service) ? service : "carriage",
    charges,
    notes: text(details.notes),
  }
}
