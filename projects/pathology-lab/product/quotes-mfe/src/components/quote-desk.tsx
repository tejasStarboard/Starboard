import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import {
  PATHOLOGY_CLIENT_TYPES,
  formatMoney,
  lineFromPanel,
  lineFromTest,
  parseNumeric,
  sumChargeLines,
  type PathologyQuoteDetails,
} from "@pathology-lab/quotes"
import { toast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Input } from "@workspace/ui/components/input"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@workspace/ui/components/item"
import { Label } from "@workspace/ui/components/label"
import { NativeSelect } from "@workspace/ui/components/native-select"
import { useMemo, useState } from "react"

import {
  getCatalog,
  previewCatalogLine,
  saveQuote,
  type PathologyChargeLine,
  type PathologyQuoteDetail,
} from "@/lib/quotes-api"

function normalizeLineAmounts(line: PathologyChargeLine): PathologyChargeLine {
  return {
    ...line,
    buyAmount: line.buyAmount == null ? null : parseNumeric(line.buyAmount),
    sellAmount: line.sellAmount == null ? null : parseNumeric(line.sellAmount),
  }
}

export function QuoteDesk({ detail }: { detail: PathologyQuoteDetail }) {
  const queryClient = useQueryClient()
  const catalogQuery = useQuery({
    queryKey: ["pathology-catalog"],
    queryFn: getCatalog,
  })
  const [clientName, setClientName] = useState(
    detail.quote.customerNameSnapshot ?? ""
  )
  const [clientEmail, setClientEmail] = useState(
    detail.quote.customerEmailSnapshot ?? ""
  )
  const [details, setDetails] = useState<PathologyQuoteDetails>(
    detail.quote.details
  )
  const [lines, setLines] = useState<PathologyChargeLine[]>(
    detail.chargeLines.map(normalizeLineAmounts)
  )
  const [validTo, setValidTo] = useState(
    detail.quote.validTo ? detail.quote.validTo.slice(0, 10) : ""
  )

  const totals = useMemo(
    () =>
      sumChargeLines(
        lines.map((line) => ({
          buyAmount: parseNumeric(line.buyAmount),
          sellAmount: parseNumeric(line.sellAmount),
          includedInTotal: true,
        }))
      ),
    [lines]
  )

  const saveMutation = useMutation({
    mutationFn: () =>
      saveQuote(detail.quote.id, {
        customerNameSnapshot: clientName.trim() || null,
        customerEmailSnapshot: clientEmail.trim() || null,
        displayCurrency: detail.quote.displayCurrency,
        validTo: validTo ? new Date(validTo).toISOString() : null,
        details,
        chargeLines: lines,
      }),
    onSuccess: async (saved) => {
      setLines(saved.chargeLines.map(normalizeLineAmounts))
      await queryClient.invalidateQueries({ queryKey: ["pathology-quotes"] })
      toast.success("Quote saved")
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Could not save quote"
      )
    },
  })

  async function addLine(
    kind: "test" | "panel" | "surcharge",
    catalogId: string
  ) {
    if (!catalogId) return
    try {
      const line = await previewCatalogLine(
        detail.quote.id,
        kind,
        catalogId,
        details.rateListId
      )
      setLines((current) => [...current, line])
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not add catalog item"
      )
    }
  }

  function applyRateList(rateListId: PathologyQuoteDetails["rateListId"]) {
    setDetails((current) => ({ ...current, rateListId }))
    setLines((current) =>
      current.map((line) => {
        const catalogId = line.details.catalogId
        if (!catalogId) return line
        const next =
          line.details.catalogKind === "panel"
            ? lineFromPanel(catalogId, rateListId)
            : line.details.catalogKind === "test" ||
                line.details.catalogKind === "send_out"
              ? lineFromTest(catalogId, rateListId)
              : null
        if (!next) return line
        return {
          ...line,
          buyAmount: next.buyAmount,
          sellAmount: next.sellAmount,
        }
      })
    )
  }

  const catalog = catalogQuery.data

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center justify-between border-b px-4 py-3">
        <div>
          <p className="text-xs text-muted-foreground">
            <Link to="/" className="hover:underline">
              Quotes
            </Link>
          </p>
          <h1 className="font-mono text-sm">{detail.quote.quoteNumber}</h1>
          <p className="text-xs text-muted-foreground">
            {detail.quote.shortId}
          </p>
          <p className="text-xs text-muted-foreground">{detail.quote.status}</p>
        </div>
        <div className="flex items-center gap-3">
          <p className="text-sm tabular-nums">
            {formatMoney(totals.sell, detail.quote.displayCurrency)}
          </p>
          <Button
            size="sm"
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
          >
            Save quote
          </Button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 gap-6 overflow-auto p-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="flex flex-col gap-6">
          <section className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="client-name">Client</Label>
              <Input
                id="client-name"
                value={clientName}
                onChange={(event) => setClientName(event.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="client-type">Client type</Label>
              <NativeSelect
                id="client-type"
                className="w-full"
                value={details.clientType ?? "hospital"}
                onChange={(event) =>
                  setDetails((current) => ({
                    ...current,
                    clientType: event.target
                      .value as PathologyQuoteDetails["clientType"],
                  }))
                }
              >
                {PATHOLOGY_CLIENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type.replaceAll("_", " ")}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="grid gap-1.5 sm:col-span-2">
              <Label htmlFor="client-email">Email</Label>
              <Input
                id="client-email"
                type="email"
                value={clientEmail}
                onChange={(event) => setClientEmail(event.target.value)}
              />
            </div>
          </section>

          <section className="grid gap-3">
            <h2 className="text-sm font-medium">Tests and panels</h2>
            <div className="flex flex-wrap gap-2">
              <NativeSelect
                aria-label="Add test"
                defaultValue=""
                onChange={(event) => {
                  void addLine("test", event.target.value)
                  event.target.value = ""
                }}
              >
                <option value="">Add test</option>
                {(catalog?.tests ?? []).map((test) => (
                  <option key={test.id} value={test.id}>
                    {test.name}
                  </option>
                ))}
              </NativeSelect>
              <NativeSelect
                aria-label="Add panel"
                defaultValue=""
                onChange={(event) => {
                  void addLine("panel", event.target.value)
                  event.target.value = ""
                }}
              >
                <option value="">Add panel</option>
                {(catalog?.panels ?? []).map((panel) => (
                  <option key={panel.id} value={panel.id}>
                    {panel.name}
                  </option>
                ))}
              </NativeSelect>
            </div>
          </section>

          <section className="grid gap-3">
            <h2 className="text-sm font-medium">Surcharges</h2>
            <NativeSelect
              aria-label="Add surcharge"
              defaultValue=""
              onChange={(event) => {
                void addLine("surcharge", event.target.value)
                event.target.value = ""
              }}
            >
              <option value="">Add surcharge</option>
              {(catalog?.surcharges ?? []).map((surcharge) => (
                <option key={surcharge.id} value={surcharge.id}>
                  {surcharge.name}
                </option>
              ))}
            </NativeSelect>
          </section>

          <section className="grid gap-2">
            <h2 className="text-sm font-medium">Lines</h2>
            {lines.length === 0 ? (
              <Empty className="border p-4">
                <EmptyHeader>
                  <EmptyTitle>No lines yet</EmptyTitle>
                  <EmptyDescription>
                    Add a test, panel, or surcharge to price this quote.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <ItemGroup className="gap-0 overflow-hidden border">
                {lines.map((line, index) => (
                  <Item
                    key={`${line.code}-${index}`}
                    className="rounded-none border-x-0 border-t border-b-0 first:border-t-0"
                  >
                    <ItemContent>
                      <ItemTitle className="text-sm">{line.name}</ItemTitle>
                      <ItemDescription>{line.code}</ItemDescription>
                      <ItemDescription>{line.kind}</ItemDescription>
                    </ItemContent>
                    <ItemActions>
                      <Input
                        className="w-24"
                        value={String(line.sellAmount ?? "")}
                        onChange={(event) =>
                          setLines((current) =>
                            current.map((item, itemIndex) =>
                              itemIndex === index
                                ? { ...item, sellAmount: event.target.value }
                                : item
                            )
                          )
                        }
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setLines((current) =>
                            current.filter(
                              (_, itemIndex) => itemIndex !== index
                            )
                          )
                        }
                      >
                        Remove
                      </Button>
                    </ItemActions>
                  </Item>
                ))}
              </ItemGroup>
            )}
          </section>
        </div>

        <aside className="grid h-fit gap-3 rounded-md border p-3">
          <h2 className="text-sm font-medium">Terms</h2>
          <div className="grid gap-1.5">
            <Label htmlFor="rate-list">Rate list</Label>
            <NativeSelect
              id="rate-list"
              className="w-full"
              value={details.rateListId ?? "walk_in"}
              onChange={(event) =>
                applyRateList(
                  event.target.value as PathologyQuoteDetails["rateListId"]
                )
              }
            >
              {(catalog?.rateLists ?? []).map((rateList) => (
                <option key={rateList.id} value={rateList.id}>
                  {rateList.label}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="tat-sla">TAT SLA</Label>
            <Input
              id="tat-sla"
              value={details.tatSla ?? ""}
              onChange={(event) =>
                setDetails((current) => ({
                  ...current,
                  tatSla: event.target.value,
                }))
              }
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="payment-terms">Payment terms</Label>
            <Input
              id="payment-terms"
              value={details.paymentTerms ?? ""}
              onChange={(event) =>
                setDetails((current) => ({
                  ...current,
                  paymentTerms: event.target.value,
                }))
              }
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="specimen-policy">Specimen rejection</Label>
            <Input
              id="specimen-policy"
              value={details.specimenRejectionPolicy ?? ""}
              onChange={(event) =>
                setDetails((current) => ({
                  ...current,
                  specimenRejectionPolicy: event.target.value,
                }))
              }
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="valid-to">Valid to</Label>
            <Input
              id="valid-to"
              type="date"
              value={validTo}
              onChange={(event) => setValidTo(event.target.value)}
            />
          </div>
        </aside>
      </div>
    </div>
  )
}
