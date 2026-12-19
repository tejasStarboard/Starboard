import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { settingsKeys } from "@/lib/settings-query-keys"
import {
  clearCarrierCredentials,
  createPricingTier,
  fetchCarriers,
  fetchCompany,
  fetchMember,
  fetchMembers,
  fetchProfile,
  fetchTeamRoles,
  listPricingTiers,
  removeMember,
  saveCarrierCredentials,
  saveCompany,
  saveProfile,
  uploadAvatar,
  updateMemberRole,
  uploadLogo,
  type CompanyResponse,
  type ProfileResponse,
} from "@/lib/settings-api"
import type {
  CarrierCredentials,
  CarrierListItem,
  CompanySettingsPatch,
  ProfilePreferencesPatch,
} from "@/lib/settings-schemas"

export function useCompanyQuery(orgId: string | undefined) {
  return useQuery({
    queryKey: settingsKeys.company(orgId ?? ""),
    queryFn: fetchCompany,
    enabled: Boolean(orgId),
  })
}

export function useCompanyMutations(orgId: string | undefined) {
  const queryClient = useQueryClient()
  const key = settingsKeys.company(orgId ?? "")

  const save = useMutation({
    mutationFn: (patch: CompanySettingsPatch) => saveCompany(patch),
    onSuccess: (saved) => queryClient.setQueryData(key, saved),
  })

  const logo = useMutation({
    mutationFn: (file: File) => uploadLogo(file),
    onSuccess: (saved) =>
      queryClient.setQueryData(key, (prev: CompanyResponse | undefined) =>
        prev
          ? { ...prev, logoKey: saved.logoKey, logoUrl: saved.logoUrl }
          : saved
      ),
  })

  return { save, logo }
}

export function useProfileQuery(userId: string | undefined) {
  return useQuery({
    queryKey: settingsKeys.profile(userId ?? ""),
    queryFn: fetchProfile,
    enabled: Boolean(userId),
  })
}

export function useProfileMutations(userId: string | undefined) {
  const queryClient = useQueryClient()
  const key = settingsKeys.profile(userId ?? "")

  const save = useMutation({
    mutationFn: (patch: ProfilePreferencesPatch) => saveProfile(patch),
    onSuccess: (saved) => queryClient.setQueryData(key, saved),
  })

  const avatar = useMutation({
    mutationFn: (file: File) => uploadAvatar(file),
    onSuccess: (saved) =>
      queryClient.setQueryData(key, (prev: ProfileResponse | undefined) =>
        prev
          ? { ...prev, imageKey: saved.imageKey, imageUrl: saved.imageUrl }
          : saved
      ),
  })

  return { save, avatar }
}

export function useCarriersQuery(orgId: string | undefined) {
  return useQuery({
    queryKey: settingsKeys.carriers(orgId ?? ""),
    queryFn: fetchCarriers,
    enabled: Boolean(orgId),
  })
}

export function useCarrierMutations(orgId: string | undefined) {
  const queryClient = useQueryClient()
  const key = settingsKeys.carriers(orgId ?? "")

  const patchCarrier = (updated: CarrierListItem) => {
    queryClient.setQueryData(
      key,
      (current: CarrierListItem[] | undefined) =>
        current?.map((item) => (item.slug === updated.slug ? updated : item))
    )
  }

  const save = useMutation({
    mutationFn: ({
      slug,
      credentials,
    }: {
      slug: string
      credentials: CarrierCredentials
    }) => saveCarrierCredentials(slug, credentials),
    onSuccess: patchCarrier,
  })

  const clear = useMutation({
    mutationFn: (slug: string) => clearCarrierCredentials(slug),
    onSuccess: patchCarrier,
  })

  return { save, clear }
}

export function useMembersQuery(orgId: string | undefined) {
  return useQuery({
    queryKey: settingsKeys.members(orgId ?? ""),
    queryFn: fetchMembers,
    enabled: Boolean(orgId),
  })
}

export function useMemberQuery(
  orgId: string | undefined,
  memberId: string | null
) {
  return useQuery({
    queryKey: [...settingsKeys.members(orgId ?? ""), memberId ?? ""],
    queryFn: () => fetchMember(memberId ?? ""),
    enabled: Boolean(orgId && memberId),
  })
}

export function useTeamRolesQuery(orgId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: settingsKeys.roles(orgId ?? ""),
    queryFn: fetchTeamRoles,
    enabled: Boolean(orgId) && enabled,
  })
}

export function useMemberMutations(orgId: string | undefined) {
  const queryClient = useQueryClient()
  const invalidate = () => {
    if (!orgId) return
    void queryClient.invalidateQueries({
      queryKey: settingsKeys.members(orgId),
    })
  }

  const updateRole = useMutation({
    mutationFn: ({ memberId, roleId }: { memberId: string; roleId: string }) =>
      updateMemberRole(memberId, roleId),
    onSuccess: invalidate,
  })

  const remove = useMutation({
    mutationFn: (memberId: string) => removeMember(memberId),
    onSuccess: invalidate,
  })

  return { updateRole, remove }
}

export function usePricingTiersQuery() {
  return useQuery({
    queryKey: settingsKeys.pricingTiers,
    queryFn: listPricingTiers,
  })
}

export function useCreatePricingTierMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createPricingTier,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: settingsKeys.pricingTiers }),
  })
}
