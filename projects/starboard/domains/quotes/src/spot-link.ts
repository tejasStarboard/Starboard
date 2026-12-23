/**
 * Messages between the quote page and the Spot Rates browser extension.
 * Only searches, rates, the quote's route and containers, and "open your panel"
 * cross this link. Never carrier logins, cookies, customers or prices.
 */
import { z } from "zod"

export const SPOT_LINK_PORT = "starboard-spot-rates"

/** Set by the `key` in the extension's manifest, so it is the same everywhere. */
export const SPOT_EXTENSION_ID = "fjimlnmliknglblffekpahidaghdegck"

/**
 * Where "Install Now" goes. Publishing to the Chrome Web Store assigns the
 * final ID, so update this and the ID above from the store listing.
 */
export const SPOT_EXTENSION_INSTALL_URL = `https://chromewebstore.google.com/detail/${SPOT_EXTENSION_ID}`

const portCodeSchema = z.string().regex(/^[A-Z]{2}[A-Z0-9]{3}$/)

const spotContainerSchema = z.object({
  containerType: z.string().min(1),
  qty: z.number().int().positive(),
  weightKg: z.number().positive(),
})

/** What the quote on screen holds, to fill the extension's form with. */
export const spotQuoteInputsSchema = z.object({
  quoteId: z.string().min(1),
  /** Empty while the quote has no port there. */
  originCode: z.union([portCodeSchema, z.literal("")]),
  destinationCode: z.union([portCodeSchema, z.literal("")]),
  containers: z.array(spotContainerSchema),
  /** The quote's spot rates switch, and the page's search behind it. */
  spot: z.object({
    on: z.boolean(),
    departsFrom: z.iso.date(),
    /** When the search for this route and date began; `null` without one. */
    searchedAt: z.number().nullable(),
  }),
})

export const spotSearchSchema = z.object({
  originCode: portCodeSchema,
  destinationCode: portCodeSchema,
  containers: z.array(spotContainerSchema).min(1),
  /** Earliest departure wanted. */
  etd: z.iso.date(),
})

const spotChargeSchema = z.object({
  group: z.enum(["freight", "origin", "destination", "other"]),
  name: z.string(),
  currency: z.string(),
  unitPrice: z.number(),
  quantity: z.number(),
  unit: z.enum(["Per Eq", "Per B/L", "Flat"]),
  containerType: z.string().nullable(),
})

const spotRateSchema = z.object({
  id: z.string(),
  carrierName: z.string(),
  productName: z.string(),
  vesselName: z.string().nullable(),
  voyageNumber: z.string().nullable(),
  departure: z.string().nullable(),
  arrival: z.string().nullable(),
  transitDays: z.number().int().nonnegative().nullable(),
  viaPorts: z.array(z.string()),
  /** Carrier port codes for `viaPorts`, in the same order. */
  viaPortCodes: z.array(z.string().nullable()).optional(),
  charges: z.array(spotChargeSchema),
})

const spotCarrierSchema = z.object({ id: z.string(), name: z.string() })

export const spotPageMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("search"), search: spotSearchSchema }),
  /**
   * `null` makes the extension forget every quote it was told about. A page
   * tells it again when it is next shown.
   */
  z.object({
    type: z.literal("quote-inputs"),
    quote: spotQuoteInputsSchema.nullable(),
  }),
  /** Only honoured straight from a click on the page. */
  z.object({ type: z.literal("open-panel") }),
  /** Keeps the extension awake while carriers are still answering. */
  z.object({ type: z.literal("ping") }),
])

export const spotExtensionMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("carriers"),
    searching: z.array(spotCarrierSchema),
    signedOut: z.array(spotCarrierSchema),
  }),
  z.object({
    type: z.literal("rates"),
    carrierId: z.string(),
    rates: z.array(spotRateSchema),
  }),
  z.object({
    type: z.literal("failed"),
    /** `null` when the whole search failed. */
    carrierId: z.string().nullable(),
    message: z.string(),
  }),
  z.object({ type: z.literal("done") }),
  z.object({ type: z.literal("panel"), opened: z.boolean() }),
  /** The person asked in the panel to switch spot rates on and search. */
  z.object({
    type: z.literal("enable-spot"),
    quoteId: z.string().min(1),
    etd: z.iso.date(),
  }),
])

export type SpotQuoteInputs = z.infer<typeof spotQuoteInputsSchema>
export type SpotSearch = z.infer<typeof spotSearchSchema>
export type SpotCharge = z.infer<typeof spotChargeSchema>
export type SpotRate = z.infer<typeof spotRateSchema>
export type SpotCarrier = z.infer<typeof spotCarrierSchema>
export type SpotPageMessage = z.infer<typeof spotPageMessageSchema>
export type SpotExtensionMessage = z.infer<typeof spotExtensionMessageSchema>
