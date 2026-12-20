import type { BindableRecord } from "@workspace/documents"
import type { BookingDetailRow } from "@workspace/bookings"

function partyLabel(party: {
  name?: string
  email?: string
  address?: string
}) {
  return [party.name, party.email, party.address].filter(Boolean).join(" · ")
}

export function bookingToBindableRecord(
  booking: BookingDetailRow
): BindableRecord {
  const form = booking.form
  return {
    fields: {
      id: booking.id,
      bookingId: booking.quoteShortId || booking.id.slice(0, 8).toUpperCase(),
      status: booking.status,
      mode: booking.mode,
      carrierSlug: booking.carrierSlug,
      quoteNumber: booking.quoteNumber,
      customerNameSnapshot: booking.customerNameSnapshot,
      originName: booking.originName,
      destinationName: booking.destinationName,
      displayCurrency: booking.displayCurrency,
    },
    collections: {
      booking: [
        {
          details: {
            mode: booking.mode,
            carrierSlug: booking.carrierSlug,
            externalBookingId: booking.externalBookingId,
            externalQuoteId: booking.externalQuoteId,
          },
        },
      ],
      cargo: [
        {
          details: {
            form: {
              containerTypes: form.containerTypes.join(", "),
              weight: form.weight,
              qty: form.qty,
              cargoDescription: form.cargoDescription,
              additionalServices: form.additionalServices,
              bookingParty: partyLabel(form.bookingParty ?? {}),
              shipper: partyLabel(form.shipper ?? {}),
            },
          },
        },
      ],
      carrier: [
        {
          details: { form: { extras: JSON.stringify(form.extras ?? {}) } },
        },
      ],
    },
  }
}
