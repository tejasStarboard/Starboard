import { z } from "zod"

export const crmWriteSchema = z.object({
  name: z.string().optional(),
  status: z.string().optional(),
  isActive: z.boolean().optional(),
  details: z.unknown().optional(),
  accountId: z.string().nullable().optional(),
  contactId: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  companyName: z.string().nullable().optional(),
  kind: z.string().optional(),
  subject: z.string().optional(),
  body: z.string().nullable().optional(),
  parentKind: z.string().optional(),
  parentId: z.string().optional(),
  dueAt: z.string().nullable().optional(),
  completedAt: z.string().nullable().optional(),
  stage: z.string().optional(),
  amount: z.string().nullable().optional(),
  currency: z.string().optional(),
  quoteId: z.string().nullable().optional(),
})
