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
