import type { CompanyType } from "@workspace/quotes"

import type { FreightCapability } from "./capabilities"

export type FreightAccountDetails = {
  roles: CompanyType[]
  website: string | null
  phone: string | null
  billingAddress: string | null
  capabilities: FreightCapability[]
}

export type FreightContactDetails = {
  title: string | null
}

export type FreightRateCharge = {
  name: string
  kind: string
  buyAmount: string
  currency: string
  quantity: string
  unit: string | null
  calcMethod: string
  isBaseFreight: boolean
}

export type FreightRateRequestDetails = {
  origin: string | null
  destination: string | null
  mode: string | null
  equipment: string | null
  currency: string
  buyAmount: string | null
  validFrom: string | null
  validTo: string | null
  vendorNameSnapshot: string | null
  laneKey: string | null
  service: "carriage" | "origin" | "destination"
  charges: FreightRateCharge[]
  notes: string | null
}

export function emptyFreightAccountDetails(): FreightAccountDetails {
  return {
    roles: ["customer"],
    website: null,
    phone: null,
    billingAddress: null,
    capabilities: [],
  }
}

export function emptyFreightContactDetails(): FreightContactDetails {
  return { title: null }
}

export function emptyFreightRateRequestDetails(): FreightRateRequestDetails {
  return {
    origin: null,
    destination: null,
    mode: "fcl",
    equipment: "40HC",
    currency: "USD",
    buyAmount: null,
    validFrom: null,
    validTo: null,
    vendorNameSnapshot: null,
    laneKey: null,
    service: "carriage",
    charges: [],
    notes: null,
  }
}

export function accountHasRole(
  details: FreightAccountDetails,
  role: CompanyType
): boolean {
  return details.roles.includes(role)
}

export {
  FREIGHT_CAPABILITY_SCOPE_KINDS,
  FREIGHT_CAPABILITY_SERVICES,
  VENDOR_COMPANY_ROLES,
  VENDOR_SUBTYPE_ROLES,
  companyIsCustomer,
  companyIsVendor,
  companyServesService,
  isFreightCapabilityService,
  isVendorCompanyRole,
  isVendorSubtypeRole,
  rolesForService,
  servicesForRoles,
  type FreightCapability,
  type FreightCapabilityScope,
  type FreightCapabilityScopeKind,
  type FreightCapabilityService,
  type VendorSubtypeRole,
} from "./capabilities"
export {
  carrierServesMode,
  endpointFromValue,
  vendorMatchesLane,
  type LaneEndpoint,
  type LaneMatchQuery,
} from "./capabilities-match"
