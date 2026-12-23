import { z } from "zod"

const currency = z.string().regex(/^[A-Z]{3}$/)

/** Validates a rate table read back from storage or sent by a client. */
export const fxRateTableSchema = z.object({
  base: currency,
  rates: z.record(
    currency,
    z.object({
      rate: z.number().positive(),
      date: z.iso.date(),
      fetchedAt: z.iso.datetime(),
      manual: z.boolean().optional(),
    })
  ),
})
