import { z } from "zod"

export const profilePreferencesSchema = z.object({
  name: z.string().trim().min(1, "Display name is required"),
  timezone: z.string().min(1, "Timezone is required"),
  weekStartsOn: z.enum(["monday", "sunday"]),
  notifyQuotes: z.boolean(),
  notifyTeam: z.boolean(),
  notifyProduct: z.boolean(),
})

export type ProfilePreferences = z.infer<typeof profilePreferencesSchema>

export const profilePreferencesPatchSchema = profilePreferencesSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, "No changes to save")

export type ProfilePreferencesPatch = z.infer<
  typeof profilePreferencesPatchSchema
>

const optionalUrl = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || z.url().safeParse(value).success,
    "Enter a valid URL"
  )

export const companySettingsSchema = z.object({
  name: z.string().trim().min(1, "Company name is required"),
  legalName: z.string(),
  website: optionalUrl,
  phone: z.string(),
  taxId: z.string(),
  addressLine1: z.string(),
  addressLine2: z.string(),
  zip: z.string(),
  city: z.string(),
  state: z.string(),
  country: z.string().min(1, "Country is required"),
})

export type CompanySettings = z.infer<typeof companySettingsSchema>

export const companySettingsPatchSchema = companySettingsSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, "No changes to save")

export type CompanySettingsPatch = z.infer<typeof companySettingsPatchSchema>

export const carrierCredentialsSchema = z.object({
  username: z.string().trim().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
})

export type CarrierCredentials = z.infer<typeof carrierCredentialsSchema>

export const carrierListItemSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  type: z.string().max(10),
  sortOrder: z.number(),
  configured: z.boolean(),
  configuredAt: z.string().nullable(),
  username: z.string().nullable(),
})

export type CarrierListItem = z.infer<typeof carrierListItemSchema>

export const teamMemberSchema = z.object({
  id: z.string(),
  userId: z.string(),
  name: z.string(),
  email: z.string(),
  imageUrl: z.string().nullable(),
  role: z.string(),
  roleId: z.string(),
  roleKey: z.string(),
  joinedAt: z.string(),
})

export type TeamMember = z.infer<typeof teamMemberSchema>

export const teamRoleSchema = z.object({
  id: z.string(),
  key: z.string(),
  name: z.string(),
})

export type TeamRole = z.infer<typeof teamRoleSchema>
