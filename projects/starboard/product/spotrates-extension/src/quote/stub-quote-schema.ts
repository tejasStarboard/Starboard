import { z } from "zod"

const routeFields = {
  origin: z.string().trim().min(1, "Select an origin"),
  destination: z.string().trim().min(1, "Select a destination"),
}

function differentDestination(
  value: { origin: string; destination: string },
  ctx: z.RefinementCtx
) {
  if (value.origin && value.destination && value.origin === value.destination) {
    ctx.addIssue({
      code: "custom",
      path: ["destination"],
      message: "Choose a different destination",
    })
  }
}

const positiveAmount = (message: string) =>
  z.number({ error: message }).positive(message)

export const lclQuoteFormSchema = z
  .object({
    ...routeFields,
    pieces: positiveAmount("Enter packages"),
    weightKg: positiveAmount("Enter weight"),
    volumeCbm: positiveAmount("Enter volume"),
  })
  .superRefine(differentDestination)

export const airQuoteFormSchema = z
  .object({
    ...routeFields,
    pieces: positiveAmount("Enter pieces"),
    weightKg: positiveAmount("Enter weight"),
  })
  .superRefine(differentDestination)

export type LclQuoteFormValues = z.infer<typeof lclQuoteFormSchema>
export type AirQuoteFormValues = z.infer<typeof airQuoteFormSchema>

export const lclQuoteFormDefaults: LclQuoteFormValues = {
  origin: "",
  destination: "",
  pieces: 1,
  weightKg: 1,
  volumeCbm: 1,
}

export const airQuoteFormDefaults: AirQuoteFormValues = {
  origin: "",
  destination: "",
  pieces: 1,
  weightKg: 1,
}
