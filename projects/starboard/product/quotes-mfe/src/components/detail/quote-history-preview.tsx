import {
  formatMoney,
  formatQuoteStatusLabel,
  parseNumeric,
} from "@workspace/quotes"
import { Badge } from "@workspace/ui/components/badge"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@workspace/ui/components/item"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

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

function cargoFacts(cargo: QuoteDetail["lanes"][number]["cargos"][number]) {
  return [
    cargo.containerType,
    cargo.cargoType,
    cargo.pieces != null ? `${cargo.pieces} pcs` : null,
    cargo.weightKg ? `${cargo.weightKg} kg` : null,
  ].filter((value): value is string => Boolean(value))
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
          <div className="flex flex-wrap gap-1.5">
            {detail.quote.labels.map((label) => (
              <Badge key={label} variant="outline">
                {label}
              </Badge>
            ))}
          </div>
        ) : null}
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="font-mono text-sm font-medium">Lanes</h2>
        {detail.lanes.length === 0 ? (
          <Empty className="border p-4">
            <EmptyHeader>
              <EmptyTitle>No lanes on this version</EmptyTitle>
              <EmptyDescription>
                This snapshot has no origin or destination.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ItemGroup className="gap-3">
            {detail.lanes.map((lane) => {
              const leg = primaryLeg(lane.legs)
              const origin = locationLabel(lane.originName, lane.originCode)
              const destination = locationLabel(
                lane.destinationName,
                lane.destinationCode
              )
              return (
                <Item key={lane.id} variant="outline" className="items-start">
                  <ItemContent>
                    <ItemTitle className="text-sm">
                      {origin || "Origin"} → {destination || "Destination"}
                    </ItemTitle>
                    {leg?.carrierNameSnapshot ? (
                      <ItemDescription>
                        {leg.carrierNameSnapshot}
                      </ItemDescription>
                    ) : null}
                    {lane.cargos.length > 0 ? (
                      <ItemGroup className="mt-2 gap-1">
                        {lane.cargos.map((cargo) => {
                          const facts = cargoFacts(cargo)
                          return (
                            <Item key={cargo.id} size="xs" className="px-0">
                              <ItemContent className="flex-row flex-wrap gap-2">
                                {facts.length > 0 ? (
                                  facts.map((fact) => (
                                    <ItemDescription key={fact}>
                                      {fact}
                                    </ItemDescription>
                                  ))
                                ) : (
                                  <ItemDescription>Cargo</ItemDescription>
                                )}
                              </ItemContent>
                            </Item>
                          )
                        })}
                      </ItemGroup>
                    ) : null}
                  </ItemContent>
                  <ItemActions>
                    <span className="font-mono text-xs text-muted-foreground">
                      {modeLabel(lane.primaryServiceType) || "Mode"}
                    </span>
                  </ItemActions>
                </Item>
              )
            })}
          </ItemGroup>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-mono text-sm font-medium">Charges</h2>
        {charges.length === 0 ? (
          <Empty className="border p-4">
            <EmptyHeader>
              <EmptyTitle>No charge lines on this version</EmptyTitle>
              <EmptyDescription>
                Buy and sell amounts appear after rates are added.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Charge</TableHead>
                <TableHead>Buy</TableHead>
                <TableHead>Sell</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {charges.map((line) => (
                <TableRow key={line.id}>
                  <TableCell>{line.name}</TableCell>
                  <TableCell className="tabular-nums">
                    {money(line.buyAmount, line.currency || currency)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {money(line.sellAmount, line.currency || currency)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      <footer className="flex flex-wrap gap-6 border-t pt-4 text-sm">
        <div>
          <p className="text-muted-foreground">Sell</p>
          <p className="tabular-nums">
            {money(detail.quote.totalSellAmount, currency)}
          </p>
        </div>
        <div>
          <p className="text-muted-foreground">Buy</p>
          <p className="tabular-nums">
            {money(detail.quote.totalBuyAmount, currency)}
          </p>
        </div>
      </footer>
    </article>
  )
}
