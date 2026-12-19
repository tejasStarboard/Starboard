import {
  formatMoney,
  formatQuoteStatusLabel,
  parseNumeric,
} from "@workspace/quotes"

import { QuoteStatusBadge } from "@/components/shared/quote-status-badge"
import { companyTypeLabel, locationLabel, modeLabel } from "@/lib/quote-display"
import { primaryLeg } from "@/lib/quote-legs"
import type { ChargeLine, QuoteDetail } from "@/lib/quotes-api"

function money(amount: string | null, currency: string): string {
  return formatMoney(parseNumeric(amount), currency)
}

function previewCharges(detail: QuoteDetail): ChargeLine[] {
  const fromLanes = detail.lanes.flatMap((lane) =>
    lane.legs
      .filter((leg) => !leg.isRateAlternative)
      .flatMap((leg) => leg.chargeLines)
  )
  return fromLanes.length > 0 ? fromLanes : detail.chargeLines
}

export function QuoteHistoryPreview({ detail }: { detail: QuoteDetail }) {
  const currency = detail.quote.displayCurrency
  const charges = previewCharges(detail)
  const customer =
    detail.quote.customerNameSnapshot?.trim() || "Untitled customer"

  return (
    <article className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <header className="flex flex-col gap-3 border-b pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-mono text-lg font-medium">
            {detail.quote.shortId}
          </h1>
          <QuoteStatusBadge status={detail.quote.status} />
        </div>
        <p className="text-sm text-muted-foreground">
          {detail.rfq.subject?.trim() || detail.quote.quoteNumber}
        </p>
        <dl className="grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted-foreground">Customer</dt>
            <dd className="text-sm">{customer}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Company type</dt>
            <dd className="text-sm">
              {companyTypeLabel(detail.quote.customerCompanyType) || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Incoterm</dt>
            <dd className="text-sm">{detail.quote.incoterm || "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Commodity</dt>
            <dd className="text-sm">{detail.quote.commodity || "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Pricing tier</dt>
            <dd className="text-sm">
              {detail.quote.pricingTierNameSnapshot || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Status</dt>
            <dd className="text-sm">
              {formatQuoteStatusLabel(detail.quote.status)}
            </dd>
          </div>
        </dl>
        {detail.quote.labels.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5">
            {detail.quote.labels.map((label) => (
              <li
                key={label}
                className="border px-2 py-0.5 text-xs text-muted-foreground"
              >
                {label}
              </li>
            ))}
          </ul>
        ) : null}
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="font-mono text-sm font-medium">Lanes</h2>
        {detail.lanes.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No lanes on this version.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {detail.lanes.map((lane) => {
              const leg = primaryLeg(lane.legs)
              const origin = locationLabel(lane.originName, lane.originCode)
              const destination = locationLabel(
                lane.destinationName,
                lane.destinationCode
              )
              return (
                <li key={lane.id} className="border p-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-medium">
                      {origin || "Origin"} → {destination || "Destination"}
                    </p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {modeLabel(lane.primaryServiceType) || "Mode"}
                    </p>
                  </div>
                  {leg?.carrierNameSnapshot ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {leg.carrierNameSnapshot}
                    </p>
                  ) : null}
                  {lane.cargos.length > 0 ? (
                    <ul className="mt-2 flex flex-col gap-1 text-xs text-muted-foreground">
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
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-mono text-sm font-medium">Charges</h2>
        {charges.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No charge lines on this version.
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b text-xs text-muted-foreground">
              <tr>
                <th className="py-2 pr-3 font-medium">Charge</th>
                <th className="py-2 pr-3 font-medium">Buy</th>
                <th className="py-2 font-medium">Sell</th>
              </tr>
            </thead>
            <tbody>
              {charges.map((line) => (
                <tr key={line.id} className="border-b border-border/60">
                  <td className="py-2 pr-3">{line.name}</td>
                  <td className="py-2 pr-3 tabular-nums">
                    {money(line.buyAmount, line.currency || currency)}
                  </td>
                  <td className="py-2 tabular-nums">
                    {money(line.sellAmount, line.currency || currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <footer className="flex flex-wrap gap-6 border-t pt-4 text-sm">
        <p>
          <span className="text-muted-foreground">Sell </span>
          <span className="tabular-nums">
            {money(detail.quote.totalSellAmount, currency)}
          </span>
        </p>
        <p>
          <span className="text-muted-foreground">Buy </span>
          <span className="tabular-nums">
            {money(detail.quote.totalBuyAmount, currency)}
          </span>
        </p>
      </footer>
    </article>
  )
}
