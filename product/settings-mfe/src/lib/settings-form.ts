import {
  companySettingsPatchSchema,
  profilePreferencesPatchSchema,
  type CompanySettings,
  type CompanySettingsPatch,
  type ProfilePreferences,
  type ProfilePreferencesPatch,
} from "@/lib/settings-schemas"
import type { CompanyResponse } from "@/lib/settings-api"

export function toCompanyFormValues(company: CompanyResponse): CompanySettings {
  return {
    name: company.name,
    legalName: company.legalName,
    website: company.website,
    phone: company.phone,
    taxId: company.taxId,
    addressLine1: company.addressLine1,
    addressLine2: company.addressLine2,
    zip: company.zip,
    city: company.city,
    state: company.state,
    country: company.country || "US",
  }
}

export function dirtyCompanyPatch(
  values: CompanySettings,
  fieldMeta: Record<string, { isDirty?: boolean } | undefined>
): CompanySettingsPatch {
  const patch: CompanySettingsPatch = {}
  for (const key of Object.keys(values) as Array<keyof CompanySettings>) {
    if (fieldMeta[key]?.isDirty) {
      Object.assign(patch, { [key]: values[key] })
    }
  }
  return companySettingsPatchSchema.parse(patch)
}

export function dirtyProfilePatch(
  values: ProfilePreferences,
  fieldMeta: Record<string, { isDirty?: boolean } | undefined>
): ProfilePreferencesPatch {
  const patch: ProfilePreferencesPatch = {}
  for (const key of Object.keys(values) as Array<keyof ProfilePreferences>) {
    if (fieldMeta[key]?.isDirty) {
      Object.assign(patch, { [key]: values[key] })
    }
  }
  return profilePreferencesPatchSchema.parse(patch)
}
