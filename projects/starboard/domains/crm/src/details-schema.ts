import {
  COMPANY_TYPES,
  FREIGHT_LANE_MODES,
  optionValues,
} from "@workspace/quotes"
import { z } from "zod"

import {
  FREIGHT_CAPABILITY_SCOPE_KINDS,
  FREIGHT_CAPABILITY_SERVICES,
} from "./capabilities"

const companyTypeValues = optionValues(COMPANY_TYPES)

const optionalText = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform((value) => value || null)

export const freightCapabilityScopeSchema = z.object({
  kind: z.enum(FREIGHT_CAPABILITY_SCOPE_KINDS),
  value: z.string().trim().min(1),
})

export const freightCapabilitySchema = z.object({
  service: z.enum(FREIGHT_CAPABILITY_SERVICES),
  mode: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((value) => value || null)
    .refine(
      (value) =>
        value == null ||
        (FREIGHT_LANE_MODES as readonly string[]).includes(value),
      "Unknown lane mode"
    ),
  scopes: z.array(freightCapabilityScopeSchema).default([]),
})

export const freightAccountDetailsSchema = z.object({
  roles: z.array(z.enum(companyTypeValues)).default(["customer"]),
  website: optionalText,
  phone: optionalText,
  billingAddress: optionalText,
  capabilities: z.array(freightCapabilitySchema).default([]),
})

export const freightContactDetailsSchema = z.object({
  title: optionalText,
})

export const freightRateChargeSchema = z.object({
  name: z.string().trim().min(1),
  kind: z.string().trim().min(1).default("freight"),
  buyAmount: z.string().trim().min(1),
  currency: z.string().trim().min(1).default("USD"),
  quantity: z.string().trim().min(1).default("1"),
  unit: optionalText,
  calcMethod: z.string().trim().min(1).default("flat"),
  isBaseFreight: z.boolean().default(false),
})

export const freightRateRequestDetailsSchema = z.object({
  origin: optionalText,
  destination: optionalText,
  mode: optionalText,
  equipment: optionalText,
  currency: z.string().trim().min(1).default("USD"),
  buyAmount: optionalText,
  validFrom: optionalText,
  validTo: optionalText,
  vendorNameSnapshot: optionalText,
  laneKey: optionalText,
  service: z.enum(FREIGHT_CAPABILITY_SERVICES).default("carriage"),
  charges: z.array(freightRateChargeSchema).default([]),
  notes: optionalText,
})
