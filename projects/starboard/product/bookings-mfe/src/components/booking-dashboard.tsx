import { BoatIcon } from "@phosphor-icons/react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { RemoteTopBar } from "@workspace/ui/components/remote-top-bar"
import { Link, useNavigate, useSearch } from "@tanstack/react-router"
import { BOOKING_STATUS_LABELS, carriersForMode } from "@workspace/bookings"
import { toast, useQueryErrorToast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { useMemo, useState } from "react"

import { createBooking, listBookings, listWonQuotes } from "@/lib/bookings-api"

const QUOTE_NONE = "none"
const MODES = [
  { value: "fcl", label: "FCL" },
  { value: "lcl", label: "LCL" },
  { value: "air", label: "Air" },
  { value: "ftl", label: "FTL" },
  { value: "ltl", label: "LTL" },
] as const

export function BookingDashboard() {
  const navigate = useNavigate()
  const search = useSearch({ strict: false }) as { quoteId?: string }
  const queryClient = useQueryClient()
  const quotesQuery = useQuery({
    queryKey: ["won-quotes"],
    queryFn: listWonQuotes,
  })
  const bookingsQuery = useQuery({
    queryKey: ["bookings"],
    queryFn: listBookings,
  })
  useQueryErrorToast(quotesQuery.error)
  useQueryErrorToast(bookingsQuery.error)

  const [quoteId, setQuoteId] = useState(search.quoteId ?? "")
  const [mode, setMode] = useState("fcl")
  const carriers = useMemo(() => carriersForMode(mode), [mode])
  const [carrierSlug, setCarrierSlug] = useState(
    carriers[0]?.slug ?? "unlisted"
  )

  const quoteItems = useMemo(
    () => [
      { value: QUOTE_NONE, label: "Select quote" },
      ...(quotesQuery.data ?? []).map((quote) => ({
        value: quote.id,
        label: `${quote.quoteNumber} · ${quote.customerNameSnapshot ?? "No customer"}`,
      })),
    ],
    [quotesQuery.data]
  )
  const carrierItems = useMemo(
    () =>
      carriers.length === 0
        ? [{ value: "unlisted", label: "Unlisted carrier" }]
        : carriers.map((carrier) => ({
            value: carrier.slug,
            label: carrier.name,
          })),
    [carriers]
  )

  const create = useMutation({
    mutationFn: () =>
      createBooking({
        quoteId,
        mode,
        carrierSlug: carriers.length > 0 ? carrierSlug : "unlisted",
      }),
    onSuccess: (item) => {
      void queryClient.invalidateQueries({ queryKey: ["bookings"] })
      void navigate({ to: "/$bookingId", params: { bookingId: item.id } })
    },
    onError: (err: Error) => toast.error(err.message),
  })

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-auto">
      <RemoteTopBar icon={<BoatIcon />} rootLabel="Bookings" />

      <section className="border-b px-4 py-3">
        <h2 className="mb-2 text-xs font-medium">Create from a won quote</h2>
        <div className="flex flex-wrap items-end gap-2">
          <Field className="w-56">
            <FieldLabel>Quote</FieldLabel>
            <Select
              items={quoteItems}
              value={quoteId || QUOTE_NONE}
              onValueChange={(value) => {
                if (value == null) return
                setQuoteId(value === QUOTE_NONE ? "" : String(value))
              }}
            >
              <SelectTrigger size="sm" className="w-full" aria-label="Quote">
                <SelectValue />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                {quoteItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field className="w-28">
            <FieldLabel>Mode</FieldLabel>
            <Select
              items={[...MODES]}
              value={mode}
              onValueChange={(value) => {
                if (value == null) return
                const next = String(value)
                setMode(next)
                const nextCarriers = carriersForMode(next)
                setCarrierSlug(nextCarriers[0]?.slug ?? "unlisted")
              }}
            >
              <SelectTrigger size="sm" className="w-full" aria-label="Mode">
                <SelectValue />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                {MODES.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field className="w-44">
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
          <Button
            size="sm"
            disabled={!quoteId || create.isPending}
            onClick={() => create.mutate()}
          >
            Create booking
          </Button>
        </div>
      </section>

      <section className="flex flex-col gap-2 px-4 py-3">
        <h2 className="text-xs font-medium">Won quotes</h2>
        {(quotesQuery.data ?? []).map((quote) => (
          <Card key={quote.id} size="sm">
            <CardHeader>
              <CardTitle>
                {quote.quoteNumber} ·{" "}
                {quote.customerNameSnapshot ?? "No customer"}
              </CardTitle>
              <CardAction>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setQuoteId(quote.id)}
                >
                  Use
                </Button>
              </CardAction>
            </CardHeader>
          </Card>
        ))}
      </section>

      <section className="flex flex-col gap-2 px-4 py-3">
        <h2 className="text-xs font-medium">Bookings</h2>
        {(bookingsQuery.data ?? []).map((booking) => (
          <Card key={booking.id} size="sm">
            <CardContent>
              <Link
                to="/$bookingId"
                params={{ bookingId: booking.id }}
                className="hover:underline"
              >
                {booking.carrierSlug} · {booking.mode.toUpperCase()} ·{" "}
                {BOOKING_STATUS_LABELS[booking.status]}
              </Link>
            </CardContent>
          </Card>
        ))}
      </section>
    </div>
  )
}
