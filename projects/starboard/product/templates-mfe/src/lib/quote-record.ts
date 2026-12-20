import { apiRequest } from "@workspace/api-client"
import {
  proposalBindFields,
  proposalEquipmentRows,
  proposalPriceRows,
  type BindableRecord,
  type LetterheadFields,
} from "@workspace/documents"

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
  const containers = [
    { type: "20GP", freight: "5115.00" },
    { type: "40GP", freight: "6315.00" },
    { type: "40HC", freight: "6315.00" },
  ]
  const route = {
    originName: "Shanghai",
    originCode: "CNSHA",
    originCountry: "CN",
    destinationName: "Los Angeles",
    destinationCode: "USLAX",
    destinationCountry: "US",
  }
  const source = {
    quote: {
      quoteNumber: "Q-2026-8J885U",
      shortId: "8J885U",
      displayCurrency: "USD",
      incoterm: null,
      commodity: null,
      validTo: "2026-12-31",
      createdAt: "2026-12-18",
      customerNameSnapshot: null,
      customerEmailSnapshot: null,
      totalSellAmount: "18075.00",
    },
    lanes: [
      {
        primaryServiceType: "ocean_fcl",
        ...route,
        cargos: containers.map((item) => ({
          cargoType: "General",
          containerType: item.type,
          pieces: 1,
        })),
        legs: containers.map((item) => ({
          ...route,
          carrierNameSnapshot: "ZIM",
          transitDaysMin: 14,
          transitDaysMax: 14,
          inScope: true,
          isRateAlternative: false,
          fcl: { containerType: item.type, containerQty: 1 },
          chargeLines: [
            {
              name: "Ocean Freight",
              kind: "freight",
              currency: "USD",
              sellAmount: item.freight,
              isBaseFreight: true,
              includedInTotal: true,
            },
            {
              name: "File Charges",
              kind: "surcharge",
              currency: "USD",
              sellAmount: "110.00",
              isBaseFreight: false,
              includedInTotal: true,
            },
          ],
        })),
      },
    ],
    chargeLines: [],
  }
  return {
    fields: {
      ...source.quote,
      status: "draft",
      details: { incoterm: null, commodity: null },
      mode: "ocean_fcl",
      ...route,
      ...proposalBindFields(source),
    },
    collections: {
      quote: [
        {
          details: { incoterm: null, commodity: null },
          displayCurrency: "USD",
        },
      ],
      routing: [
        {
          mode: "ocean_fcl",
          ...route,
        },
      ],
      cargo: source.lanes[0]!.cargos.map((row) => ({ ...row, details: row })),
      equipment: source.lanes[0]!.legs.map((row) => ({
        ...row,
        details: row.fcl,
      })),
      charge: source.lanes[0]!.legs.flatMap((leg) => leg.chargeLines),
      accessorial: [],
      proposalEquipment: proposalEquipmentRows(source),
      price: proposalPriceRows(source),
    },
  }
}

export function quoteToBindableRecord(detail: QuoteDetail): BindableRecord {
  const lane = detail.lanes[0]
  const source = {
    quote: detail.quote,
    lanes: detail.lanes,
    chargeLines: detail.chargeLines,
  }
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
      originCountry: lane?.originCountry ?? null,
      destinationCountry: lane?.destinationCountry ?? null,
      ...proposalBindFields(source),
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
      proposalEquipment: proposalEquipmentRows(source),
      price: proposalPriceRows(source),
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
