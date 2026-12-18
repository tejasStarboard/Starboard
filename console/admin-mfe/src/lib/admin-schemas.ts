import { z } from "zod"

export const apiKeyCreateSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
})

export type ApiKeyCreate = z.infer<typeof apiKeyCreateSchema>

export const webhookEndpointSchema = z.object({
  url: z.url("Enter a valid URL"),
  secret: z.string().min(8, "Secret must be at least 8 characters"),
})

export type WebhookEndpointInput = z.infer<typeof webhookEndpointSchema>

export const vaultSetSchema = z.object({
  path: z.string().trim().min(1, "Path is required"),
  value: z.string().min(1, "Value is required"),
})

export type VaultSetInput = z.infer<typeof vaultSetSchema>

export const vaultPrefixSchema = z.object({
  prefix: z.string(),
})

export type VaultPrefixInput = z.infer<typeof vaultPrefixSchema>

export const bannerSchema = z.object({
  message: z.string(),
  enabled: z.boolean(),
})

export type BannerInput = z.infer<typeof bannerSchema>

export const announcementSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  body: z.string().trim().min(1, "Body is required"),
})

export const superadminGrantSchema = z.object({
  email: z.email("Enter a valid email"),
})

export type SuperadminGrantInput = z.infer<typeof superadminGrantSchema>

export type AnnouncementInput = z.infer<typeof announcementSchema>
