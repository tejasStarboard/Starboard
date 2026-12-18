import { z } from "zod"

export const flagCreateSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1, "Flag key is required")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Use letters, numbers, dots, underscores, or hyphens"
    ),
})

export type FlagCreateInput = z.infer<typeof flagCreateSchema>

export const flagOverrideSchema = z.object({
  orgId: z.string().min(1, "Select an organization"),
  key: z.string().trim().min(1, "Flag key is required"),
  enabled: z.boolean(),
})

export type FlagOverrideInput = z.infer<typeof flagOverrideSchema>
