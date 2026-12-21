import type { CompanyType } from "@workspace/quotes"

export const FREIGHT_CAPABILITY_SERVICES = [
  "carriage",
  "origin",
  "destination",
] as const

export type FreightCapabilityService =
  (typeof FREIGHT_CAPABILITY_SERVICES)[number]

export const FREIGHT_CAPABILITY_SCOPE_KINDS = ["country", "location"] as const

export type FreightCapabilityScopeKind =
  (typeof FREIGHT_CAPABILITY_SCOPE_KINDS)[number]

export type FreightCapabilityScope = {
  kind: FreightCapabilityScopeKind
  value: string
}

export type FreightCapability = {
  service: FreightCapabilityService
  mode: string | null
  scopes: FreightCapabilityScope[]
}

export const VENDOR_COMPANY_ROLES = [
  "vendor",
  "agent",
  "carrier",
  "origin_agent",
  "dest_agent",
] as const satisfies readonly CompanyType[]

export const VENDOR_SUBTYPE_ROLES = [
  "carrier",
  "origin_agent",
  "dest_agent",
] as const satisfies readonly CompanyType[]

export type VendorSubtypeRole = (typeof VENDOR_SUBTYPE_ROLES)[number]

export function isFreightCapabilityService(
  value: string | null | undefined
): value is FreightCapabilityService {
  return value === "carriage" || value === "origin" || value === "destination"
}

export function isVendorCompanyRole(
  role: string
): role is (typeof VENDOR_COMPANY_ROLES)[number] {
  return (VENDOR_COMPANY_ROLES as readonly string[]).includes(role)
}

export function isVendorSubtypeRole(role: string): role is VendorSubtypeRole {
  return (VENDOR_SUBTYPE_ROLES as readonly string[]).includes(role)
}

export function companyIsVendor(roles: readonly string[]): boolean {
  return roles.some((role) => isVendorCompanyRole(role))
}

export function companyIsCustomer(roles: readonly string[]): boolean {
  return roles.includes("customer") && !companyIsVendor(roles)
}

export function rolesForService(
  service: FreightCapabilityService
): readonly CompanyType[] {
  if (service === "carriage") return ["carrier", "vendor", "agent"]
  if (service === "origin") return ["origin_agent", "vendor", "agent"]
  return ["dest_agent", "vendor", "agent"]
}

export function companyServesService(
  roles: readonly string[],
  service: FreightCapabilityService
): boolean {
  return rolesForService(service).some((role) => roles.includes(role))
}

export function servicesForRoles(
  roles: readonly string[]
): FreightCapabilityService[] {
  return FREIGHT_CAPABILITY_SERVICES.filter((service) =>
    companyServesService(roles, service)
  )
}
