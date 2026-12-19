import { apiRequest } from "@workspace/api-client"

import type {
  CarrierCredentials,
  CarrierListItem,
  CompanySettingsPatch,
  ProfilePreferencesPatch,
  TeamMember,
  TeamRole,
} from "@/lib/settings-schemas"

export type CompanyResponse = {
  id: string
  name: string
  slug: string
  legalName: string
  website: string
  phone: string
  taxId: string
  addressLine1: string
  addressLine2: string
  zip: string
  city: string
  state: string
  country: string
  logoKey: string | null
  logoUrl: string | null
}

export type ProfileResponse = {
  id: string
  email: string
  name: string
  timezone: string
  weekStartsOn: "monday" | "sunday"
  notifyQuotes: boolean
  notifyTeam: boolean
  notifyProduct: boolean
  imageKey: string | null
  imageUrl: string | null
}

export async function fetchCompany(): Promise<CompanyResponse> {
  return apiRequest<CompanyResponse>("/api/v1/settings/company")
}

export async function saveCompany(
  patch: CompanySettingsPatch
): Promise<CompanyResponse> {
  return apiRequest<CompanyResponse>("/api/v1/settings/company", {
    method: "PUT",
    body: JSON.stringify(patch),
  })
}

export async function uploadLogo(file: File): Promise<CompanyResponse> {
  const form = new FormData()
  form.set("file", file)
  return apiRequest<CompanyResponse>("/api/v1/settings/company/logo", {
    method: "PUT",
    body: form,
  })
}

export async function fetchProfile(): Promise<ProfileResponse> {
  return apiRequest<ProfileResponse>("/api/v1/settings/profile")
}

export async function saveProfile(
  patch: ProfilePreferencesPatch
): Promise<ProfileResponse> {
  return apiRequest<ProfileResponse>("/api/v1/settings/profile", {
    method: "PUT",
    body: JSON.stringify(patch),
  })
}

export async function uploadAvatar(file: File): Promise<ProfileResponse> {
  const form = new FormData()
  form.set("file", file)
  return apiRequest<ProfileResponse>("/api/v1/settings/profile/avatar", {
    method: "PUT",
    body: form,
  })
}

export async function fetchCarriers(): Promise<CarrierListItem[]> {
  const data = await apiRequest<{ carriers: CarrierListItem[] }>(
    "/api/v1/settings/carriers"
  )
  return data.carriers
}

export async function saveCarrierCredentials(
  slug: string,
  credentials: CarrierCredentials
): Promise<CarrierListItem> {
  return apiRequest<CarrierListItem>(`/api/v1/settings/carriers/${slug}`, {
    method: "PUT",
    body: JSON.stringify(credentials),
  })
}

export async function clearCarrierCredentials(
  slug: string
): Promise<CarrierListItem> {
  return apiRequest<CarrierListItem>(`/api/v1/settings/carriers/${slug}`, {
    method: "DELETE",
  })
}

export async function fetchMembers(): Promise<TeamMember[]> {
  const data = await apiRequest<{ members: TeamMember[] }>(
    "/api/v1/settings/members"
  )
  return data.members
}

export async function fetchMember(memberId: string): Promise<TeamMember> {
  const data = await apiRequest<{ member: TeamMember }>(
    `/api/v1/settings/members/${memberId}`
  )
  return data.member
}

export async function fetchTeamRoles(): Promise<TeamRole[]> {
  const data = await apiRequest<{ roles: TeamRole[] }>("/api/v1/settings/roles")
  return data.roles
}

export async function updateMemberRole(
  memberId: string,
  roleId: string
): Promise<TeamMember> {
  const data = await apiRequest<{ member: TeamMember }>(
    `/api/v1/settings/members/${memberId}`,
    {
      method: "PATCH",
      body: JSON.stringify({ roleId }),
    }
  )
  return data.member
}

export async function removeMember(memberId: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(`/api/v1/settings/members/${memberId}`, {
    method: "DELETE",
  })
}

export type PricingTier = {
  id: string
  name: string
  isGlobalDefault: boolean
  marginMode: string
  marginValue: string
  currency: string
}

export async function listPricingTiers(): Promise<PricingTier[]> {
  const body = await apiRequest<{ items: PricingTier[] }>(
    "/api/v1/quotes/pricing-tiers"
  )
  return body.items
}

export async function createPricingTier(input: {
  name: string
  marginValue: string
  isGlobalDefault: boolean
}): Promise<PricingTier> {
  return apiRequest<PricingTier>("/api/v1/quotes/pricing-tiers", {
    method: "POST",
    body: JSON.stringify({
      name: input.name,
      marginMode: "percentage",
      marginValue: input.marginValue,
      isGlobalDefault: input.isGlobalDefault,
    }),
  })
}
