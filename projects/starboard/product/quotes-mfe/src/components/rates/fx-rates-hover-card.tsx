import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@workspace/ui/components/combobox"
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@workspace/ui/components/hover-card"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@workspace/ui/components/item"
import { Label } from "@workspace/ui/components/label"
import { useRef, useState } from "react"

import type { QuoteFx } from "@/hooks/use-quote-fx"

const moment = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
})

// For reading only; totals are calculated with the full rate.
const decimals = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const names = new Intl.DisplayNames(["en"], { type: "currency" })

function matches(code: string, query: string) {
  const text = `${code} ${names.of(code) ?? ""}`.toLowerCase()
  return text.includes(query.trim().toLowerCase())
}

/** The rates for the currencies this option charges in, with search. */
export function FxRatesHoverCard({
  fx,
  currencies,
}: {
  fx: QuoteFx
  currencies: string[]
}) {
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState<string | null>(null)
  // The search list opens outside the card, which must not close meanwhile.
  const searching = useRef(false)
  const shown =
    picked && currencies.includes(picked) ? [picked] : [...currencies]

  return (
    <HoverCard
      open={open}
      onOpenChange={(next) => {
        if (next || !searching.current) setOpen(next)
      }}
    >
      <HoverCardTrigger
        delay={150}
        render={
          <Label
            tabIndex={0}
            className="cursor-pointer text-muted-foreground underline decoration-dashed underline-offset-4 hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring/50"
          />
        }
        onClick={() => setOpen(true)}
      >
        Explore currency conversion rates
      </HoverCardTrigger>
      <HoverCardContent
        side="bottom"
        align="start"
        className="flex max-h-72 w-md max-w-[calc(100vw-2rem)] flex-col gap-2"
      >
        <Combobox
          items={currencies}
          value={picked}
          onValueChange={setPicked}
          filter={matches}
          onOpenChange={(next) => {
            searching.current = next
          }}
        >
          <ComboboxInput
            aria-label="Search currency"
            placeholder="Search currency"
            className="w-full shrink-0"
            showClear={picked !== null}
          />
          <ComboboxContent>
            <ComboboxEmpty>No matching currency</ComboboxEmpty>
            <ComboboxList>
              {(code: string) => (
                <ComboboxItem key={code} value={code}>
                  <span className="w-10 font-medium">{code}</span>
                  <span className="text-muted-foreground">
                    {names.of(code)}
                  </span>
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
        <span className="shrink-0 text-muted-foreground">
          What 1 {fx.table.base} buys
        </span>
        <ItemGroup className="min-h-0 overflow-y-auto">
          {shown.map((code) => {
            const rate = fx.table.rates[code]
            return (
              <Item key={code} role="listitem" size="xs" variant="outline">
                <ItemContent>
                  <ItemTitle>{code}</ItemTitle>
                  <ItemDescription>{names.of(code)}</ItemDescription>
                </ItemContent>
                <ItemContent className="items-end">
                  <ItemTitle className="text-sm tabular-nums">
                    {rate ? decimals.format(rate.rate) : "No rate yet"}
                  </ItemTitle>
                  {rate ? (
                    <ItemDescription>
                      {moment.format(new Date(rate.fetchedAt))}
                    </ItemDescription>
                  ) : null}
                </ItemContent>
              </Item>
            )
          })}
        </ItemGroup>
      </HoverCardContent>
    </HoverCard>
  )
}
