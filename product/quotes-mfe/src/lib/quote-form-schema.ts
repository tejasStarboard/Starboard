import {
  COMPANY_TYPES,
  INCOTERMS,
  isP2pServiceType,
  QUOTE_LIST_MODES,
  type QuoteListMode,
} from "@workspace/quotes"
import { z } from "zod"

import type { QuoteDetail } from "@/lib/quotes-api"

const companyTypeValues = COMPANY_TYPES.map((t) => t.value) as [
  (typeof COMPANY_TYPES)[number]["value"],
  ...(typeof COMPANY_TYPES)[number]["value"][],
]

const serviceTypeValues = QUOTE_LIST_MODES.map((m) => m.value) as [
  QuoteListMode,
  ...QuoteListMode[],
]

const incotermValues = INCOTERMS as unknown as [string, ...string[]]

const amountString = z
  .string()
  .trim()
  .refine((value) => value === "" || Number.isFinite(Number(value)), {
    message: "Enter a valid amount",
  })

const optionalDateString = z
  .string()
  .refine((value) => value === "" || !Number.isNaN(Date.parse(value)), {
    message: "Enter a valid date",
  })

export const FCL_CONTAINER_TYPES = [
  "20GP",
  "20OT",
  "40GP",
  "40HC",
  "40OT",
  "45GP",
  "45HC",
  "20REEF",
  "40REEF",
  "40RH",
  "40NOR",
  "20TK",
] as const

export const CARGO_TYPES = ["box", "pallet", "crate", "weight"] as const

export const CURRENCIES = [
  "USD",
  "EUR",
  "GBP",
  "CAD",
  "AUD",
  "CNY",
  "INR",
] as const

export const FREQUENCIES = [
  { value: "once", label: "Once" },
  { value: "weekly", label: "Weekly" },
  { value: "biweekly", label: "Biweekly" },
] as const

export const DIRECTIONS = [
  { value: "export", label: "Export" },
  { value: "import", label: "Import" },
] as const

const fclContainerSchema = z.object({
  containerType: z.string(),
  qty: z.number().int().positive(),
  weightKg: amountString,
})

const cargoItemSchema = z.object({
  id: z.string(),
  cargoType: z.enum(CARGO_TYPES),
  pieces: z.string(),
  weightKg: amountString,
  lengthCm: amountString,
  widthCm: amountString,
  heightCm: amountString,
  volumeCbm: amountString,
  isHazmat: z.boolean(),
  isStackable: z.boolean(),
  isFragile: z.boolean(),
  prePalletized: z.boolean(),
})

const laneDraftSchema = z.object({
  key: z.string(),
  primaryServiceType: z.enum(serviceTypeValues),
  origin: z.string(),
  originVia: z.string(),
  destination: z.string(),
  destinationVia: z.string(),
  containers: z.array(fclContainerSchema),
  cargos: z.array(cargoItemSchema),
  freightBuy: amountString,
  freightSell: amountString,
  inScope: z.boolean(),
})

export const quoteDraftFormSchema = z
  .object({
    customerName: z.string(),
    companyType: z.union([z.enum(companyTypeValues), z.literal("")]),
    validFrom: optionalDateString,
    validTo: optionalDateString,
    incoterm: z.union([z.enum(incotermValues), z.literal("")]),
    direction: z.union([z.enum(["export", "import"]), z.literal("")]),
    displayCurrency: z.string().min(1),
    frequency: z.enum(["once", "weekly", "biweekly"]),
    pricingTierId: z.string(),
    labels: z.array(z.string().trim().min(1).max(64)).max(20),
    lanes: z.array(laneDraftSchema).min(1),
  })
  .superRefine((value, ctx) => {
    if (
      value.validFrom &&
      value.validTo &&
      Date.parse(value.validFrom) > Date.parse(value.validTo)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["validTo"],
        message: "Must be on or after the start date",
      })
    }
    value.lanes.forEach((lane, index) => {
      if (lane.primaryServiceType === "fcl" && lane.containers.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["lanes", index, "containers"],
          message: "Add at least one container type",
        })
      }
    })
  })

export type QuoteDraftFormValues = z.infer<typeof quoteDraftFormSchema>
export type LaneDraftValues = QuoteDraftFormValues["lanes"][number]
export type CargoDraftValues = LaneDraftValues["cargos"][number]

function toDateInputValue(value: string | null | undefined): string {
  if (!value) return ""
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function newCargoItem(
  overrides: Partial<CargoDraftValues> = {}
): CargoDraftValues {
  return {
    id: crypto.randomUUID(),
    cargoType: "pallet",
    pieces: "1",
    weightKg: "",
    lengthCm: "",
    widthCm: "",
    heightCm: "",
    volumeCbm: "",
    isHazmat: false,
    isStackable: true,
    isFragile: false,
    prePalletized: false,
    ...overrides,
  }
}

function emptyLane(
  serviceType: QuoteListMode = "fcl",
  overrides: Partial<LaneDraftValues> = {}
): LaneDraftValues {
  return {
    key: crypto.randomUUID(),
    primaryServiceType: serviceType,
    origin: "",
    originVia: "",
    destination: "",
    destinationVia: "",
    containers: [{ containerType: "40HC", qty: 1, weightKg: "" }],
    cargos: [newCargoItem()],
    freightBuy: "0",
    freightSell: "0",
    inScope: true,
    ...overrides,
  }
}

/** Defaults match Starboard QGS mode-enter cargo seeds. */
export function createEmptyLane(
  serviceType: QuoteListMode = "fcl"
): LaneDraftValues {
  if (serviceType === "fcl") {
    return emptyLane(serviceType)
  }
  if (isP2pServiceType(serviceType)) {
    return emptyLane(serviceType, {
      containers: [],
      cargos: [newCargoItem({ cargoType: "pallet", pieces: "1" })],
    })
  }
  if (serviceType === "air") {
    return emptyLane(serviceType, {
      containers: [],
      cargos: [
        newCargoItem({
          cargoType: "weight",
          pieces: "1",
          weightKg: "100",
          volumeCbm: "1",
        }),
      ],
    })
  }
  return emptyLane(serviceType, {
    containers: [],
    cargos: [newCargoItem({ cargoType: "weight", pieces: "1" })],
  })
}

export function createEmptyCargoItem(): CargoDraftValues {
  return newCargoItem()
}

export function quoteDetailToFormValues(
  detail: QuoteDetail,
  fallbackTierId = ""
): QuoteDraftFormValues {
  const companyType = detail.quote.customerCompanyType ?? ""
  const incoterm = detail.quote.incoterm ?? ""

  const lanes =
    detail.lanes.length > 0
      ? detail.lanes.map((lane) => {
          const leg = lane.legs[0]
          const freight =
            leg?.chargeLines.find((line) => line.isBaseFreight) ??
            leg?.chargeLines[0]
          const rawType = (lane.primaryServiceType ??
            leg?.serviceType ??
            "fcl") as QuoteListMode
          const serviceType = serviceTypeValues.includes(rawType)
            ? rawType
            : "fcl"

          const containersFromCargo = lane.cargos
            .filter((cargo) => cargo.containerType)
            .map((cargo) => ({
              containerType: cargo.containerType as string,
              qty: cargo.pieces && cargo.pieces > 0 ? cargo.pieces : 1,
              weightKg: cargo.weightKg ?? "",
            }))

          const containers =
            containersFromCargo.length > 0
              ? containersFromCargo
              : [
                  {
                    containerType: leg?.fcl?.containerType ?? "40HC",
                    qty: leg?.fcl?.containerQty ?? 1,
                    weightKg: "",
                  },
                ]

          const cargos =
            lane.cargos.filter((cargo) => !cargo.containerType).length > 0
              ? lane.cargos
                  .filter((cargo) => !cargo.containerType)
                  .map((cargo) =>
                    newCargoItem({
                      id: cargo.id,
                      cargoType: CARGO_TYPES.includes(
                        cargo.cargoType as (typeof CARGO_TYPES)[number]
                      )
                        ? (cargo.cargoType as (typeof CARGO_TYPES)[number])
                        : "pallet",
                      pieces: String(cargo.pieces ?? 1),
                      weightKg: cargo.weightKg ?? "",
                      volumeCbm: cargo.volumeCbm ?? "",
                      isHazmat: cargo.isHazmat,
                    })
                  )
              : [newCargoItem()]

          return emptyLane(serviceType, {
            key: lane.id,
            origin: lane.originName ?? lane.originCode ?? "",
            originVia: lane.originViaName ?? lane.originViaCode ?? "",
            destination: lane.destinationName ?? lane.destinationCode ?? "",
            destinationVia:
              lane.destinationViaName ?? lane.destinationViaCode ?? "",
            containers,
            cargos,
            freightBuy: freight?.buyAmount ?? "0",
            freightSell: freight?.sellAmount ?? "0",
            inScope: leg?.inScope ?? true,
          })
        })
      : [emptyLane("fcl")]

  return {
    customerName: detail.quote.customerNameSnapshot ?? "",
    companyType: (companyTypeValues.includes(
      companyType as (typeof companyTypeValues)[number]
    )
      ? companyType
      : "") as QuoteDraftFormValues["companyType"],
    validFrom: toDateInputValue(detail.quote.validFrom),
    validTo: toDateInputValue(detail.quote.validTo),
    incoterm: (INCOTERMS.includes(incoterm as (typeof INCOTERMS)[number])
      ? incoterm
      : "") as QuoteDraftFormValues["incoterm"],
    direction: "",
    displayCurrency: detail.quote.displayCurrency || "USD",
    frequency: "once",
    pricingTierId: detail.quote.pricingTierId ?? fallbackTierId,
    labels: detail.quote.labels ?? [],
    lanes,
  }
}

export function buildSavePayload(
  detail: QuoteDetail,
  value: QuoteDraftFormValues
) {
  return {
    subject: detail.rfq.subject,
    customerNameSnapshot: value.customerName || null,
    customerCompanyType: value.companyType || null,
    incoterm: value.incoterm || null,
    displayCurrency: value.displayCurrency,
    validFrom: value.validFrom || null,
    validTo: value.validTo || null,
    labels: value.labels,
    lanes: value.lanes.map((lane, laneIndex) => {
      const isFcl = lane.primaryServiceType === "fcl"
      const isAir = lane.primaryServiceType === "air"
      const isP2p = isP2pServiceType(lane.primaryServiceType)
      const primaryContainer = lane.containers[0]
      const originViaName =
        isAir || isP2p ? null : lane.originVia || null
      const destinationViaName =
        isAir || isP2p ? null : lane.destinationVia || null
      return {
        sortOrder: laneIndex,
        primaryServiceType: lane.primaryServiceType,
        originName: lane.origin || null,
        originViaName,
        destinationName: lane.destination || null,
        destinationViaName,
        cargos: isFcl
          ? lane.containers.map((container) => ({
              cargoType: "container",
              containerType: container.containerType,
              pieces: container.qty,
              weightKg: container.weightKg || null,
              volumeCbm: null,
              isHazmat: false,
              notes: null,
            }))
          : lane.cargos.map((cargo) => ({
              cargoType: cargo.cargoType,
              containerType: null,
              pieces: Number(cargo.pieces) || 1,
              weightKg: cargo.weightKg || null,
              volumeCbm: cargo.volumeCbm || null,
              isHazmat: cargo.isHazmat,
              notes: null,
            })),
        legs: [
          {
            sortOrder: 0,
            serviceType: lane.primaryServiceType,
            inScope: lane.inScope,
            scopeReason: lane.inScope ? null : "Excluded from scope",
            originName: lane.origin || null,
            destinationName: lane.destination || null,
            fcl: isFcl
              ? {
                  containerType: primaryContainer?.containerType ?? null,
                  containerQty: primaryContainer?.qty ?? 1,
                  freeDays: null,
                  demurrageNotes: null,
                }
              : null,
            air:
              lane.primaryServiceType === "air"
                ? {
                    airlineCode: null,
                    flightNumber: null,
                    chargeableWeightKg: null,
                    volumeWeightKg: null,
                    uldType: null,
                  }
                : null,
            cartage: isP2p
              ? {
                  vehicleType: null,
                  waitingHours: null,
                  distanceKm: null,
                  pickupWindow: null,
                }
              : null,
            chargeLines: [
              {
                sortOrder: 0,
                name: "Base freight",
                kind: "freight",
                currency: value.displayCurrency,
                buyAmount: lane.freightBuy,
                sellAmount: lane.freightSell,
                calcMethod: "flat",
                isBaseFreight: true,
                includedInTotal: lane.inScope,
              },
            ],
          },
        ],
      }
    }),
    chargeLines: [],
  }
}

export function laneTabLabel(lane: LaneDraftValues): string {
  const origin = lane.origin.trim() || "Origin"
  const destination = lane.destination.trim() || "Destination"
  if (!lane.origin.trim() && !lane.destination.trim()) return "New lane"
  return `${origin} → ${destination}`
}
