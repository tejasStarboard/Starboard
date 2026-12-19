import { z } from "zod"

export const graphNotificationItemSchema = z.object({
  subscriptionId: z.string().optional(),
  clientState: z.string().optional(),
  changeType: z.string().optional(),
  resource: z.string().optional(),
  resourceData: z.record(z.string(), z.unknown()).optional(),
})

export const graphWebhookBodySchema = z.object({
  value: z.array(graphNotificationItemSchema).default([]),
})

export type GraphWebhookBody = z.infer<typeof graphWebhookBodySchema>
