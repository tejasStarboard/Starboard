import { BOOKING_CHANNELS } from "@workspace/quotes"
import { z } from "zod"

const optionalText = z.string().trim().nullable().optional()

export const createBookingRequestSchema = z.object({
  channel: z.enum(BOOKING_CHANNELS).default("manual"),
  notes: optionalText,
  chargeLineIds: z.array(z.string().uuid()).optional(),
})

export type CreateBookingRequestBody = z.infer<
  typeof createBookingRequestSchema
>

export const restoreHistorySchema = z.object({
  mode: z.enum(["copy", "replace"]).optional(),
})

export type RestoreHistoryBody = z.infer<typeof restoreHistorySchema>
