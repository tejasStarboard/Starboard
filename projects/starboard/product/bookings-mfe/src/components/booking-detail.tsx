import { BoatIcon, TrayIcon } from "@phosphor-icons/react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import {
  canAmendBooking,
  type BookingFormSnapshot,
  type BookingStatus,
} from "@workspace/bookings"
import { toast, useQueryErrorToast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { RemoteTopBar } from "@workspace/ui/components/remote-top-bar"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { useEffect, useState } from "react"

import { BookingCenter } from "@/components/detail/booking-center"
import {
  BookingDetailLayout,
  BookingDetailLoading,
  useIsDesktop,
} from "@/components/detail/booking-detail-layout"
import { BookingPropertiesPanel } from "@/components/detail/booking-properties-panel"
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
  const [reason, setReason] = useState("Updated booking details")
  const [externalBookingId, setExternalBookingId] = useState("")
  const [externalQuoteId, setExternalQuoteId] = useState("")
  const [detailsOpen, setDetailsOpen] = useState(false)
  const isDesktop = useIsDesktop()

  useEffect(() => {
    if (!booking) return
    setForm(booking.form)
    setExternalBookingId(booking.externalBookingId)
    setExternalQuoteId(booking.externalQuoteId)
  }, [booking])

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["bookings"] })
    void queryClient.invalidateQueries({ queryKey: ["bookings", bookingId] })
  }

  const amend = useMutation({
    mutationFn: () => {
      if (!form) throw new Error("Form is empty")
      return amendBooking(bookingId, {
        form,
        reason,
        externalBookingId,
        externalQuoteId,
      })
    },
    onSuccess: () => {
      toast.success("Amendment saved")
      invalidate()
    },
    onError: (err: Error) => toast.error(err.message),
  })

  async function changeStatus(status: BookingStatus) {
    try {
      if (status === "confirmed") {
        await confirmBooking(bookingId)
        toast.success("Booking confirmed")
      } else if (status === "cancelled") {
        await cancelBooking(bookingId)
        toast.success("Booking cancelled")
      }
      invalidate()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Status update failed")
    }
  }

  if (!booking || !form) {
    return <BookingDetailLoading />
  }

  const editable = canAmendBooking(booking.status)
  const crumb = booking.quoteShortId || booking.id.slice(0, 6).toUpperCase()

  const propertiesPanel = (
    <BookingPropertiesPanel
      booking={booking}
      form={form}
      amendments={query.data?.amendments ?? []}
      externalBookingId={externalBookingId}
      externalQuoteId={externalQuoteId}
      disabled={!editable}
      variant={isDesktop ? "rail" : "sheet"}
      className={isDesktop ? undefined : "border-0 bg-transparent"}
      onStatusChange={changeStatus}
      onExternalBookingIdChange={setExternalBookingId}
      onExternalQuoteIdChange={setExternalQuoteId}
    />
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <RemoteTopBar
        icon={<BoatIcon />}
        rootLabel="Bookings"
        rootLink={<Link to="/" />}
        current={{ label: crumb, className: "font-mono" }}
        trailing={
          <>
            <Button
              size="sm"
              variant="ghost"
              render={<Link to="/$bookingId/preview" params={{ bookingId }} />}
            >
              PDF
            </Button>
            {booking.status !== "confirmed" ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  void deleteBooking(bookingId)
                    .then(() => {
                      window.location.assign("/bookings")
                    })
                    .catch((err: unknown) => {
                      toast.error(
                        err instanceof Error ? err.message : "Delete failed"
                      )
                    })
                }
              >
                Delete
              </Button>
            ) : null}
            {!isDesktop ? (
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label="Open details"
                aria-expanded={detailsOpen}
                onClick={() => setDetailsOpen(true)}
              >
                <TrayIcon className="size-4" />
              </Button>
            ) : null}
          </>
        }
      />
      <BookingDetailLayout
        main={
          <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden">
            <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6">
              <BookingCenter
                booking={booking}
                form={form}
                disabled={!editable}
                onFormChange={setForm}
              />
            </div>
            {editable ? (
              <form
                className="flex shrink-0 flex-wrap items-center gap-2 border-t bg-background px-4 py-2.5"
                onSubmit={(event) => {
                  event.preventDefault()
                  amend.mutate()
                }}
              >
                <Input
                  aria-label="Amendment reason"
                  placeholder="Amendment reason"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  className="h-8 min-w-40 flex-1"
                />
                <Button type="submit" size="sm" disabled={amend.isPending}>
                  {amend.isPending ? "Saving…" : "Save"}
                </Button>
              </form>
            ) : null}
          </div>
        }
        side={isDesktop ? propertiesPanel : undefined}
      />

      {!isDesktop ? (
        <Sheet open={detailsOpen} onOpenChange={setDetailsOpen}>
          <SheetContent
            side="bottom"
            className="flex !h-[70vh] max-h-[70vh] flex-col gap-0 overflow-hidden p-0"
            showCloseButton
          >
            <SheetHeader className="shrink-0 border-b pr-12">
              <SheetTitle>Details</SheetTitle>
              <SheetDescription>
                Properties, identifiers, load, and activity for this booking.
              </SheetDescription>
            </SheetHeader>
            <div className="min-h-0 flex-1 overflow-hidden">
              {propertiesPanel}
            </div>
          </SheetContent>
        </Sheet>
      ) : null}
    </div>
  )
}
