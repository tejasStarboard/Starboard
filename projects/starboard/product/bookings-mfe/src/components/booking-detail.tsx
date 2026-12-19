import { BoatIcon } from "@phosphor-icons/react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { RemoteTopBar } from "@workspace/ui/components/remote-top-bar"
import {
  BOOKING_STATUS_LABELS,
  canAmendBooking,
  canCancelBooking,
  canConfirmBooking,
  type BookingFormSnapshot,
} from "@workspace/bookings"
import { toast, useQueryErrorToast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { useEffect, useState } from "react"

import { CarrierFormFields } from "@/components/carrier-form"
import {
  amendBooking,
  cancelBooking,
  confirmBooking,
  deleteBooking,
  getBooking,
} from "@/lib/bookings-api"

export function BookingDetail({ bookingId }: { bookingId: string }) {
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: ["bookings", bookingId],
    queryFn: () => getBooking(bookingId),
  })
  useQueryErrorToast(query.error)

  const booking = query.data?.booking
  const [form, setForm] = useState<BookingFormSnapshot | null>(null)
  const [reason, setReason] = useState("Updated load details")

  useEffect(() => {
    if (booking) setForm(booking.form)
  }, [booking])

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["bookings"] })
    void queryClient.invalidateQueries({ queryKey: ["bookings", bookingId] })
  }

  const amend = useMutation({
    mutationFn: () => {
      if (!form) throw new Error("Form is empty")
      return amendBooking(bookingId, { form, reason })
    },
    onSuccess: () => {
      toast.success("Amendment saved")
      invalidate()
    },
    onError: (err: Error) => toast.error(err.message),
  })

  if (!booking || !form) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <RemoteTopBar
          icon={<BoatIcon />}
          rootLabel="Bookings"
          rootLink={<Link to="/" />}
          current={{ label: "Loading…" }}
        />
        <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
          Loading booking…
        </div>
      </div>
    )
  }

  const editable = canAmendBooking(booking.status)

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-auto">
      <RemoteTopBar
        icon={<BoatIcon />}
        rootLabel="Bookings"
        rootLink={<Link to="/" />}
        current={{
          label: `${booking.carrierSlug} · ${BOOKING_STATUS_LABELS[booking.status]}`,
        }}
        trailing={
          <div className="flex gap-1">
            {canConfirmBooking(booking.status) ? (
              <Button
                size="sm"
                onClick={() =>
                  void confirmBooking(bookingId).then(() => {
                    toast.success("Booking confirmed")
                    invalidate()
                  })
                }
              >
                Confirm
              </Button>
            ) : null}
            {canCancelBooking(booking.status) ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  void cancelBooking(bookingId).then(() => {
                    toast.success("Booking cancelled")
                    invalidate()
                  })
                }
              >
                Cancel
              </Button>
            ) : null}
            {booking.status !== "confirmed" ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  void deleteBooking(bookingId).then(() => {
                    window.location.assign("/bookings")
                  })
                }
              >
                Delete
              </Button>
            ) : null}
          </div>
        }
      />

      <div className="grid gap-6 p-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <section className="flex max-w-lg flex-col gap-3">
          <CarrierFormFields
            carrierSlug={booking.carrierSlug}
            form={form}
            disabled={!editable}
            onChange={setForm}
          />
          {editable ? (
            <>
              <Field>
                <FieldLabel htmlFor="booking-amend-reason">
                  Amendment reason
                </FieldLabel>
                <Input
                  id="booking-amend-reason"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                />
              </Field>
              <Button
                size="sm"
                onClick={() => amend.mutate()}
                disabled={amend.isPending}
              >
                Save amendment
              </Button>
            </>
          ) : null}
        </section>
        <aside>
          <h2 className="mb-2 text-xs font-medium">Amendments</h2>
          <ul className="flex flex-col gap-2">
            {(query.data?.amendments ?? []).map((item) => (
              <li key={item.id} className="rounded-md border px-3 py-2 text-xs">
                <p className="font-medium">
                  Rev {item.revision} · {BOOKING_STATUS_LABELS[item.status]}
                </p>
                <p className="text-muted-foreground">{item.reason}</p>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  )
}
