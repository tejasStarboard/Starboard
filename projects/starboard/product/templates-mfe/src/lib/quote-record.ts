import { apiRequest } from "@workspace/api-client"
import type { BindableRecord, LetterheadFields } from "@workspace/documents"

type QuoteListItem = {
  id: string
  quoteNumber: string
  customerNameSnapshot: string | null
}

export type QuoteDetail = {
  quote: {
    quoteNumber: string
    shortId: string
    status: string
    displayCurrency: string
    incoterm: string | null
    commodity: string | null
    validTo: string | null
    createdAt?: string | null
    updatedAt?: string | null
    customerNameSnapshot: string | null
    customerEmailSnapshot: string | null
    totalSellAmount: string | null
  }
  lanes: Array<{
    primaryServiceType: string | null
    originName: string | null
    originCode: string | null
    originCountry?: string | null
    destinationName: string | null
    destinationCode: string | null
    destinationCountry?: string | null
    cargos: Array<Record<string, unknown>>
    legs: Array<Record<string, unknown>>
  }>
  chargeLines: Array<Record<string, unknown>>
}

export async function listQuoteOptions(): Promise<QuoteListItem[]> {
  const body = await apiRequest<{ items: QuoteListItem[] }>(
    "/api/v1/quotes/quotes?limit=50"
  )
  return body.items
}

export async function getQuoteDetail(id: string): Promise<QuoteDetail> {
  return apiRequest<QuoteDetail>(`/api/v1/quotes/quotes/${id}`)
}

export async function getCompanyLetterhead(): Promise<LetterheadFields> {
  return apiRequest<LetterheadFields>("/api/v1/settings/company")
}

export function sampleFreightRecord(): BindableRecord {
  return {
    fields: {
      quoteNumber: "Q-2026-0001",
      shortId: "SAMPLE",
      status: "draft",
      displayCurrency: "USD",
      customerNameSnapshot: "Northwind Logistics",
      customerEmailSnapshot: "ops@northwind.example",
      validTo: "2026-12-31",
      totalSellAmount: "2450.00",
      details: { incoterm: "FOB", commodity: "Auto parts" },
      incoterm: "FOB",
      commodity: "Auto parts",
    },
    collections: {
      quote: [
        {
          details: { incoterm: "FOB", commodity: "Auto parts" },
          displayCurrency: "USD",
        },
      ],
      routing: [
        {
          mode: "fcl",
          originName: "Nhava Sheva",
          originCode: "INNSA",
          destinationName: "Rotterdam",
          destinationCode: "NLRTM",
        },
      ],
      cargo: [
        {
          cargoType: "General",
          pieces: 12,
          weightKg: "8400",
          volumeCbm: "28",
          details: {
            cargoType: "General",
            pieces: 12,
            weightKg: "8400",
            volumeCbm: "28",
            isHazmat: false,
          },
        },
      ],
      equipment: [
        {
          details: { containerType: "40HC", containerQty: 1, freeDays: 7 },
          containerType: "40HC",
          containerQty: 1,
        },
      ],
      charge: [
        {
          code: "OFR",
          name: "Ocean freight",
          kind: "freight",
          sellAmount: "2100.00",
          currency: "USD",
        },
        {
          code: "THC",
          name: "Terminal handling",
          kind: "surcharge",
          sellAmount: "350.00",
          currency: "USD",
        },
      ],
      accessorial: [],
    },
  }
}

export function quoteToBindableRecord(detail: QuoteDetail): BindableRecord {
  const lane = detail.lanes[0]
  const cargo = lane?.cargos[0] ?? {}
  const leg = lane?.legs[0] ?? {}
  return {
    fields: {
      ...detail.quote,
      details: {
        incoterm: detail.quote.incoterm,
        commodity: detail.quote.commodity,
      },
      mode: lane?.primaryServiceType ?? null,
      originName: lane?.originName ?? null,
      originCode: lane?.originCode ?? null,
      destinationName: lane?.destinationName ?? null,
      destinationCode: lane?.destinationCode ?? null,
    },
    collections: {
      quote: [
        {
          details: {
            incoterm: detail.quote.incoterm,
            commodity: detail.quote.commodity,
          },
          displayCurrency: detail.quote.displayCurrency,
        },
      ],
      routing: detail.lanes.map((item) => ({
        mode: item.primaryServiceType,
        originName: item.originName,
        originCode: item.originCode,
        destinationName: item.destinationName,
        destinationCode: item.destinationCode,
      })),
      cargo: detail.lanes.flatMap((item) =>
        item.cargos.map((row) => ({ ...row, details: row }))
      ),
      equipment: detail.lanes.flatMap((item) =>
        item.legs.map((row) => ({
          ...row,
          details: (row.fcl as Record<string, unknown> | undefined) ?? row,
        }))
      ),
      charge: detail.chargeLines.filter((line) => line.kind !== "accessorial"),
      accessorial: detail.chargeLines.filter(
        (line) => line.kind === "accessorial"
      ),
    },
  }
}

export const FALLBACK_LETTERHEAD: LetterheadFields = {
  name: "Company",
  legalName: "",
  website: "",
  phone: "",
  addressLine1: "",
  addressLine2: "",
  zip: "",
  city: "",
  state: "",
  country: "",
  logoUrl: null,
}
