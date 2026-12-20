import { apiRequest } from "@workspace/api-client"
import type { BindableRecord } from "@workspace/documents"

export type BookingListItem = {
  id: string
  quoteNumber: string
  quoteShortId: string
  customerNameSnapshot: string | null
}

export type BookingDetail = {
  id: string
  status: string
  mode: string
  carrierSlug: string
  quoteNumber: string
  quoteShortId: string
  customerNameSnapshot: string | null
  originName: string | null
  destinationName: string | null
  displayCurrency: string | null
  form: {
    containerTypes: string[]
    weight: string | null
    qty: number | null
    extras: Record<string, string>
    cargoDescription: string | null
    additionalServices: string | null
    bookingParty: { name?: string; email?: string; address?: string }
    shipper: { name?: string; email?: string; address?: string }
  }
}

function partyLabel(party: {
  name?: string
  email?: string
  address?: string
}) {
  return [party.name, party.email, party.address].filter(Boolean).join(" · ")
}

export async function listBookingOptions(): Promise<BookingListItem[]> {
  const body = await apiRequest<{ items: BookingListItem[] }>(
    "/api/v1/bookings/bookings?limit=50"
  )
  return body.items
}

export async function getBookingDetail(id: string): Promise<BookingDetail> {
  const body = await apiRequest<{ booking: BookingDetail }>(
    `/api/v1/bookings/bookings/${id}`
  )
  return body.booking
}

export function bookingToBindableRecord(detail: BookingDetail): BindableRecord {
  const form = detail.form
  return {
    fields: {
      id: detail.id,
      bookingId: detail.quoteShortId || detail.id.slice(0, 8).toUpperCase(),
      status: detail.status,
      mode: detail.mode,
      carrierSlug: detail.carrierSlug,
      quoteNumber: detail.quoteNumber,
      customerNameSnapshot: detail.customerNameSnapshot,
      originName: detail.originName,
      destinationName: detail.destinationName,
      displayCurrency: detail.displayCurrency,
    },
    collections: {
      booking: [
        {
          details: {
            mode: detail.mode,
            carrierSlug: detail.carrierSlug,
            externalBookingId: "",
            externalQuoteId: "",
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

export function sampleBookingRecord(): BindableRecord {
  return bookingToBindableRecord({
    id: "sample-booking",
    status: "requested",
    mode: "fcl",
    carrierSlug: "maersk",
    quoteNumber: "Q-2026-0001",
    quoteShortId: "SAMPLE",
    customerNameSnapshot: "Northwind Logistics",
    originName: "Nhava Sheva",
    destinationName: "Rotterdam",
    displayCurrency: "USD",
    form: {
      containerTypes: ["40HC"],
      weight: "8400",
      qty: 1,
      extras: {},
      cargoDescription: "Auto parts",
      additionalServices: null,
      bookingParty: {
        name: "Northwind Logistics",
        email: "ops@northwind.example",
        address: "12 Harbor Road",
      },
      shipper: {
        name: "Northwind Factory",
        email: "ship@northwind.example",
        address: "Pune",
      },
    },
  })
}
