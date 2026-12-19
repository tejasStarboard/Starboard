import type { JsonObject } from "@workspace/module-kit"
import {
  readPathologyLineDetails,
  readPathologyQuoteDetails,
} from "@pathology-lab/quotes"
import type {
  ChargeLineRow,
  QuoteRecordRow,
  RfqRow,
} from "@workspace/db/schema/quotes"

import type {
  PathologyChargeLine,
  PathologyQuote,
  PathologyQuoteDetail,
} from "./quote.types"

export function asJson(value: unknown): JsonObject {
  return JSON.parse(JSON.stringify(value ?? {})) as JsonObject
}

function iso(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null
}

export function mapQuote(row: QuoteRecordRow): PathologyQuote {
  return {
    id: row.id,
    orgId: row.orgId,
    rfqId: row.rfqId,
    quoteNumber: row.quoteNumber,
    shortId: row.shortId,
    status: row.status,
    version: row.version,
    displayCurrency: row.displayCurrency,
    customerNameSnapshot: row.customerNameSnapshot,
    customerEmailSnapshot: row.customerEmailSnapshot,
    validFrom: iso(row.validFrom),
    validTo: iso(row.validTo),
    totalSellAmount: row.totalSellAmount,
    totalBuyAmount: row.totalBuyAmount,
    details: readPathologyQuoteDetails(row.details),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export function mapChargeLine(row: ChargeLineRow): PathologyChargeLine {
  return {
    id: row.id,
    sortOrder: row.sortOrder,
    code: row.code,
    name: row.name,
    kind: row.kind,
    currency: row.currency,
    buyAmount: row.buyAmount,
    sellAmount: row.sellAmount,
    includedInTotal: row.includedInTotal,
    details: readPathologyLineDetails(row.details),
  }
}

export function mapDetail(
  quote: QuoteRecordRow,
  rfq: RfqRow,
  lines: ChargeLineRow[]
): PathologyQuoteDetail {
  return {
    quote: mapQuote(quote),
    rfq: {
      id: rfq.id,
      rfqNumber: rfq.rfqNumber,
      subject: rfq.subject,
    },
    chargeLines: lines
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map(mapChargeLine),
  }
}
