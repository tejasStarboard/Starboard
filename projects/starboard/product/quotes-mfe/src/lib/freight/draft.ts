import {
  COMPANY_TYPES,
  INCOTERMS,
  isP2pServiceType,
  optionValues,
  QUOTE_LIST_MODES,
  type QuoteListMode,
} from "@workspace/quotes"

import { createEmptyCargoItem, isCargoType } from "@/lib/freight/cargo"
import { emptyLane } from "@/lib/freight/lanes"
import { legsForLaneSave, type RateLaneSave } from "@/lib/quote-rate-save"
import { primaryLeg } from "@/lib/quote-legs"
import type { QuoteDraftFormValues } from "@/lib/quote-form-schema"
import type { QuoteDetail } from "@/lib/quotes-api"

const companyTypeValues = optionValues(COMPANY_TYPES)
const serviceTypeValues = optionValues(QUOTE_LIST_MODES)

function toDateInputValue(value: string | null | undefined): string {
  if (!value) return ""
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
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
          const leg = primaryLeg(lane.legs)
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
                    createEmptyCargoItem({
                      id: cargo.id,
                      cargoType: isCargoType(cargo.cargoType)
                        ? cargo.cargoType
                        : "pallet",
                      pieces: String(cargo.pieces ?? 1),
                      weightKg: cargo.weightKg ?? "",
                      volumeCbm: cargo.volumeCbm ?? "",
                      isHazmat: cargo.isHazmat,
                    })
                  )
              : [createEmptyCargoItem()]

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
    customerCompanyId: detail.quote.customerCompanyId ?? "",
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
  value: QuoteDraftFormValues,
  rates: Record<string, RateLaneSave> = {}
) {
  return {
    subject: detail.rfq.subject,
    customerCompanyId: value.customerCompanyId || null,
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
      const originViaName = isAir || isP2p ? null : lane.originVia || null
      const destinationViaName =
        isAir || isP2p ? null : lane.destinationVia || null
      const rateSave = rates[lane.key]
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
        legs: legsForLaneSave({
          detail,
          lane,
          currency: value.displayCurrency,
          rateSave,
          modes: {
            serviceType: lane.primaryServiceType,
            originName: lane.origin || null,
            destinationName: lane.destination || null,
            inScope: lane.inScope,
            fcl: isFcl
              ? {
                  containerType: primaryContainer?.containerType ?? null,
                  containerQty: primaryContainer?.qty ?? 1,
                  freeDays: null,
                  demurrageNotes: null,
                }
              : null,
            air: isAir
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
          },
        }),
      }
    }),
    chargeLines: [],
  }
}
