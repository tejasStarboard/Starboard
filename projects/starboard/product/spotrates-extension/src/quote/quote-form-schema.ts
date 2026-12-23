import { z } from "zod"

import { defaultContainerLoad, FCL_CONTAINER_TYPES } from "@/quote/containers"
import { localIsoDate } from "@/rates/fcl/view"

const containerLoadSchema = z.object({
  containerType: z.enum(FCL_CONTAINER_TYPES),
  qty: z.number().int().positive(),
  weightKg: z.number().positive("Enter weight"),
})

export const quoteFormSchema = z
  .object({
    origin: z.string().trim().min(1, "Select an origin"),
    destination: z.string().trim().min(1, "Select a destination"),
    etd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Select an ETD"),
    containers: z
      .array(containerLoadSchema)
      .min(1, "Add at least one container"),
  })
  .superRefine((value, ctx) => {
    if (
      value.origin &&
      value.destination &&
      value.origin === value.destination
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["destination"],
        message: "Choose a different destination",
      })
    }

    const types = value.containers.map((container) => container.containerType)
    if (new Set(types).size !== types.length) {
      ctx.addIssue({
        code: "custom",
        path: ["containers"],
        message: "Use each container type once",
      })
    }
  })

export type QuoteFormValues = z.infer<typeof quoteFormSchema>

export const quoteFormDefaults: QuoteFormValues = {
  origin: "",
  destination: "",
  etd: localIsoDate(new Date()),
  containers: [defaultContainerLoad("40HC")],
}
