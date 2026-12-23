import { carriersForMode } from "@workspace/bookings"
import { LANE_MODE_OPTIONS } from "@workspace/quotes"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Separator } from "@workspace/ui/components/separator"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { useMemo, useState } from "react"

import { quoteModeFromDetails } from "@/lib/booking-display"
import type { WonQuote } from "@/lib/bookings-api"

const QUOTE_NONE = "none"

export function BookingCreateDialog({
  open,
  quotes,
  initialQuoteId,
  pending,
  onOpenChange,
  onCreate,
}: {
  open: boolean
  quotes: WonQuote[]
  initialQuoteId?: string
  pending: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (input: {
    quoteId: string
    mode: string
    carrierSlug: string
    externalBookingId: string
    externalQuoteId: string
  }) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 p-0 sm:max-w-md">
        {open ? (
          <BookingCreateForm
            key={`${initialQuoteId ?? ""}:${quotes.map((quote) => quote.id).join(",")}`}
            quotes={quotes}
            initialQuoteId={initialQuoteId}
            pending={pending}
            onCreate={onCreate}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function BookingCreateForm({
  quotes,
  initialQuoteId,
  pending,
  onCreate,
}: {
  quotes: WonQuote[]
  initialQuoteId?: string
  pending: boolean
  onCreate: (input: {
    quoteId: string
    mode: string
    carrierSlug: string
    externalBookingId: string
    externalQuoteId: string
  }) => void
}) {
  const initialQuote = quotes.find((item) => item.id === (initialQuoteId ?? ""))
  const initialMode = initialQuote
    ? (quoteModeFromDetails(initialQuote.details) ?? "fcl")
    : "fcl"
  const [quoteId, setQuoteId] = useState(initialQuoteId ?? "")
  const [mode, setMode] = useState(initialMode)
  const [carrierSlug, setCarrierSlug] = useState(
    carriersForMode(initialMode)[0]?.slug ?? "unlisted"
  )
  const [externalBookingId, setExternalBookingId] = useState("")
  const [externalQuoteId, setExternalQuoteId] = useState("")
  const carriers = useMemo(() => carriersForMode(mode), [mode])

  const quoteItems = [
    { value: QUOTE_NONE, label: "Select quote", customer: "" },
    ...quotes.map((quote) => ({
      value: quote.id,
      label: quote.quoteNumber,
      customer: quote.customerNameSnapshot ?? "No customer",
    })),
  ]
  const carrierItems =
    carriers.length === 0
      ? [{ value: "unlisted", label: "Unlisted carrier" }]
      : carriers.map((carrier) => ({
          value: carrier.slug,
          label: carrier.name,
        }))

  return (
    <>
      <DialogHeader className="p-4">
        <DialogTitle>New booking</DialogTitle>
        <DialogDescription>
          Create a freight booking from a won quote. Mode can differ from the
          quote when the load moves another way.
        </DialogDescription>
      </DialogHeader>
      <Separator />
      <div className="grid gap-3 p-4">
        <Field>
          <FieldLabel>Quote</FieldLabel>
          <Select
            items={quoteItems}
            value={quoteId || QUOTE_NONE}
            onValueChange={(value) => {
              if (value == null) return
              const next = value === QUOTE_NONE ? "" : String(value)
              setQuoteId(next)
              const quote = quotes.find((item) => item.id === next)
              if (!quote) return
              const nextMode = quoteModeFromDetails(quote.details) ?? mode
              setMode(nextMode)
              setCarrierSlug(carriersForMode(nextMode)[0]?.slug ?? "unlisted")
            }}
          >
            <SelectTrigger size="sm" className="w-full" aria-label="Quote">
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {quoteItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  <span className="flex min-w-0 flex-col whitespace-normal">
                    <span>{item.label}</span>
                    {item.customer ? (
                      <span className="text-muted-foreground">
                        {item.customer}
                      </span>
                    ) : null}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel>Mode</FieldLabel>
          <Select
            items={[...LANE_MODE_OPTIONS]}
            value={mode}
            onValueChange={(value) => {
              if (value == null) return
              const next = String(value)
              setMode(next)
              setCarrierSlug(carriersForMode(next)[0]?.slug ?? "unlisted")
            }}
          >
            <SelectTrigger size="sm" className="w-full" aria-label="Mode">
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {LANE_MODE_OPTIONS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel>Carrier</FieldLabel>
          <Select
            items={carrierItems}
            value={carriers.length > 0 ? carrierSlug : "unlisted"}
            onValueChange={(value) => {
              if (value == null) return
              setCarrierSlug(String(value))
            }}
          >
            <SelectTrigger size="sm" className="w-full" aria-label="Carrier">
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {carrierItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor="external-booking-id">
            External booking ID
          </FieldLabel>
          <Input
            id="external-booking-id"
            value={externalBookingId}
            onChange={(event) => setExternalBookingId(event.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="external-quote-id">External quote ID</FieldLabel>
          <Input
            id="external-quote-id"
            value={externalQuoteId}
            onChange={(event) => setExternalQuoteId(event.target.value)}
          />
        </Field>
      </div>
      <Separator />
      <DialogFooter className="p-4">
        <Button
          size="sm"
          disabled={!quoteId || pending}
          onClick={() =>
            onCreate({
              quoteId,
              mode,
              carrierSlug: carriers.length > 0 ? carrierSlug : "unlisted",
              externalBookingId,
              externalQuoteId,
            })
          }
        >
          {pending ? "Creating…" : "Create booking"}
        </Button>
      </DialogFooter>
    </>
  )
}
