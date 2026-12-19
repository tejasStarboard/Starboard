import {
  formatMoney,
  parseNumeric,
} from "@workspace/quotes"

import {
  locationLabel,
  modeLabel,
} from "@/lib/quote-display"
import { primaryLeg } from "@/lib/quote-legs"
import type { ChargeLine, Lane, QuoteDetail } from "@/lib/quotes-api.types"

export type QuotePdfBlock =
  | { id: string; kind: "intro" }
  | { id: string; kind: "section"; title: string }
  | { id: string; kind: "lane"; lane: Lane }
  | { id: string; kind: "charge-head" }
  | { id: string; kind: "charge"; line: ChargeLine }
  | { id: string; kind: "empty-charges" }
  | { id: string; kind: "totals" }

function money(amount: string | null, currency: string): string {
  return formatMoney(parseNumeric(amount), currency)
}

function quantityLabel(value: string | null): string {
  if (!value?.trim()) return "—"
  const amount = parseNumeric(value)
  if (!Number.isFinite(amount)) return value
  return String(amount)
}

function formatDate(value: string | null): string {
  if (!value) return ""
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

export function quotePdfCharges(detail: QuoteDetail): ChargeLine[] {
  const fromLanes = detail.lanes.flatMap((lane) =>
    lane.legs
      .filter((leg) => !leg.isRateAlternative)
      .flatMap((leg) => leg.chargeLines)
  )
  const lines = fromLanes.length > 0 ? fromLanes : detail.chargeLines
  return lines.filter((line) => line.includedInTotal)
}

export function buildQuotePdfBlocks(detail: QuoteDetail): QuotePdfBlock[] {
  const charges = quotePdfCharges(detail)
  const blocks: QuotePdfBlock[] = [
    { id: "intro", kind: "intro" },
    { id: "lanes-title", kind: "section", title: "Lanes" },
  ]

  if (detail.lanes.length === 0) {
    blocks.push({
      id: "lanes-empty",
      kind: "section",
      title: "No lanes on this quote.",
    })
  } else {
    for (const lane of detail.lanes) {
      blocks.push({ id: `lane-${lane.id}`, kind: "lane", lane })
    }
  }

  blocks.push({ id: "charges-title", kind: "section", title: "Charges" })
  if (charges.length === 0) {
    blocks.push({ id: "charges-empty", kind: "empty-charges" })
  } else {
    blocks.push({ id: "charge-head", kind: "charge-head" })
    for (const line of charges) {
      blocks.push({ id: `charge-${line.id}`, kind: "charge", line })
    }
  }
  blocks.push({ id: "totals", kind: "totals" })
  return blocks
}

export function QuotePdfBlockView({
  block,
  detail,
}: {
  block: QuotePdfBlock
  detail: QuoteDetail
}) {
  const currency = detail.quote.displayCurrency

  if (block.kind === "intro") {
    const customer =
      detail.quote.customerNameSnapshot?.trim() || "Untitled customer"
    const validFrom = formatDate(detail.quote.validFrom)
    const validTo = formatDate(detail.quote.validTo)
    const validity =
      validFrom && validTo
        ? `${validFrom} – ${validTo}`
        : validTo || validFrom || "—"

    return (
      <section className="mb-5 border-b border-neutral-300 pb-4">
        <p className="font-mono text-[11px] tracking-wide text-neutral-500 uppercase">
          Quote
        </p>
        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="font-mono text-xl font-medium text-black">
            {detail.quote.quoteNumber}
          </h1>
          <p className="font-mono text-sm text-neutral-600">
            {detail.quote.shortId}
          </p>
        </div>
        {detail.rfq.subject?.trim() ? (
          <p className="mt-1 text-sm text-neutral-700">
            {detail.rfq.subject.trim()}
          </p>
        ) : null}
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
          <div>
            <dt className="text-[11px] text-neutral-500">Customer</dt>
            <dd>{customer}</dd>
          </div>
          <div>
            <dt className="text-[11px] text-neutral-500">Validity</dt>
            <dd>{validity}</dd>
          </div>
          <div>
            <dt className="text-[11px] text-neutral-500">Incoterm</dt>
            <dd>{detail.quote.incoterm || "—"}</dd>
          </div>
          <div>
            <dt className="text-[11px] text-neutral-500">Commodity</dt>
            <dd>{detail.quote.commodity || "—"}</dd>
          </div>
          <div>
            <dt className="text-[11px] text-neutral-500">Currency</dt>
            <dd>{currency}</dd>
          </div>
        </dl>
      </section>
    )
  }

  if (block.kind === "section") {
    const empty = block.title.startsWith("No ")
    return empty ? (
      <p className="mb-4 text-sm text-neutral-500">{block.title}</p>
    ) : (
      <h2 className="mb-2 font-mono text-sm font-medium text-black">
        {block.title}
      </h2>
    )
  }

  if (block.kind === "lane") {
    const lane = block.lane
    const leg = primaryLeg(lane.legs)
    const origin = locationLabel(lane.originName, lane.originCode)
    const destination = locationLabel(lane.destinationName, lane.destinationCode)
    const transit =
      leg?.transitDaysMin != null || leg?.transitDaysMax != null
        ? [leg.transitDaysMin, leg.transitDaysMax]
            .filter((value) => value != null)
            .join("–") + " days"
        : null

    return (
      <article className="mb-3 border border-neutral-300 p-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm font-medium text-black">
            {origin || "Origin"} → {destination || "Destination"}
          </p>
          <p className="font-mono text-[11px] text-neutral-500">
            {modeLabel(lane.primaryServiceType) || "Mode"}
          </p>
        </div>
        {leg?.carrierNameSnapshot ? (
          <p className="mt-1 text-xs text-neutral-600">
            {leg.carrierNameSnapshot}
          </p>
        ) : null}
        {transit ? (
          <p className="mt-1 text-xs text-neutral-600">Transit {transit}</p>
        ) : null}
        {lane.cargos.length > 0 ? (
          <ul className="mt-2 flex flex-col gap-1 text-xs text-neutral-600">
            {lane.cargos.map((cargo) => (
              <li key={cargo.id}>
                {[
                  cargo.containerType,
                  cargo.cargoType,
                  cargo.pieces != null ? `${cargo.pieces} pcs` : null,
                  cargo.weightKg ? `${cargo.weightKg} kg` : null,
                ]
                  .filter(Boolean)
                  .join(" · ") || "Cargo"}
              </li>
            ))}
          </ul>
        ) : null}
      </article>
    )
  }

  if (block.kind === "charge-head") {
    return (
      <div className="grid grid-cols-[minmax(0,1fr)_5.5rem_7rem] border-b border-neutral-300 py-1.5 text-[11px] text-neutral-500">
        <span>Charge</span>
        <span className="text-right">Qty</span>
        <span className="text-right">Amount</span>
      </div>
    )
  }

  if (block.kind === "charge") {
    const line = block.line
    return (
      <div className="grid grid-cols-[minmax(0,1fr)_5.5rem_7rem] border-b border-neutral-200 py-1.5 text-sm">
        <span>{line.name}</span>
        <span className="text-right tabular-nums text-neutral-600">
          {quantityLabel(line.quantity)}
        </span>
        <span className="text-right tabular-nums">
          {money(line.sellAmount, line.currency || currency)}
        </span>
      </div>
    )
  }

  if (block.kind === "empty-charges") {
    return (
      <p className="mb-4 text-sm text-neutral-500">
        No charge lines on this quote.
      </p>
    )
  }

  return (
    <footer className="mt-4 flex justify-end border-t border-neutral-300 pt-3 text-sm">
      <p>
        <span className="text-neutral-500">Total </span>
        <span className="font-medium tabular-nums">
          {money(detail.quote.totalSellAmount, currency)}
        </span>
      </p>
    </footer>
  )
}
