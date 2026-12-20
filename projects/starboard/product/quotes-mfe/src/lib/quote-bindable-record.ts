import {
  proposalBindFields,
  proposalEquipmentRows,
  proposalPriceRows,
  type BindableRecord,
} from "@workspace/documents"

import type { QuoteDetail } from "@/lib/quotes-api.types"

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
          details: row.fcl ?? row,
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
