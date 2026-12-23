import type { BookingDetailRow, BookingFormSnapshot } from "@workspace/bookings"
import { Badge } from "@workspace/ui/components/badge"
import {
  Item,
  ItemContent,
  ItemGroup,
  ItemTitle,
} from "@workspace/ui/components/item"

import { BookingEditForm } from "@/components/detail/booking-edit-form"
import {
  BookingFact,
  BookingFactList,
} from "@/components/detail/booking-readonly"
import {
  bookingRouteTitle,
  cargoConfigSummary,
  carrierLabel,
  modeLabel,
  routePlaceDetail,
} from "@/lib/booking-display"

export function BookingCenter({
  booking,
  form,
  disabled,
  onFormChange,
}: {
  booking: BookingDetailRow
  form: BookingFormSnapshot
  disabled: boolean
  onFormChange: (form: BookingFormSnapshot) => void
}) {
  const cargoLines = cargoConfigSummary(booking)
  const originVia = routePlaceDetail(
    booking.originViaName,
    booking.originViaCode
  )
  const destinationVia = routePlaceDetail(
    booking.destinationViaName,
    booking.destinationViaCode
  )

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 border p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-medium text-balance">
              {bookingRouteTitle(booking)}
            </h3>
            <p className="text-xs text-muted-foreground">
              {carrierLabel(booking.carrierSlug, form.extras)}
            </p>
            <p className="text-xs text-muted-foreground">Won quote</p>
          </div>
          <Badge variant="outline">{modeLabel(booking.mode)}</Badge>
        </div>

        <BookingFactList>
          <BookingFact
            label="Origin"
            value={routePlaceDetail(
              booking.originName,
              booking.originCode,
              booking.originCountry
            )}
          />
          <BookingFact
            label="Destination"
            value={routePlaceDetail(
              booking.destinationName,
              booking.destinationCode,
              booking.destinationCountry
            )}
          />
          {originVia !== "—" ? (
            <BookingFact label="Origin via" value={originVia} />
          ) : null}
          {destinationVia !== "—" ? (
            <BookingFact label="Destination via" value={destinationVia} />
          ) : null}
        </BookingFactList>

        <div className="border-t pt-4">
          <h3 className="mb-3 text-base font-medium">Cargo</h3>
          {cargoLines.length > 0 ? (
            <ItemGroup className="gap-1.5">
              {cargoLines.map((line) => (
                <Item key={line} size="xs" className="px-0">
                  <ItemContent>
                    <ItemTitle className="text-sm">{line}</ItemTitle>
                  </ItemContent>
                </Item>
              ))}
            </ItemGroup>
          ) : (
            <BookingFactList>
              <BookingFact
                label="Equipment"
                value={
                  form.containerTypes.length > 0
                    ? form.containerTypes.join(", ")
                    : "—"
                }
              />
              <BookingFact
                label="Quantity"
                value={
                  form.qty != null
                    ? String(form.qty)
                    : form.extras.pieces?.trim() || "—"
                }
              />
            </BookingFactList>
          )}
        </div>
      </div>

      <div className="border p-4">
        <BookingEditForm
          carrierSlug={booking.carrierSlug}
          form={form}
          disabled={disabled}
          onChange={onFormChange}
        />
      </div>
    </div>
  )
}
