import type { BookingFormSnapshot } from "./abstract-booking-carrier-form"
import { extraField, NamedCarrierForm } from "./carrier-form"

export class CmaCgmBookingForm extends NamedCarrierForm {
  readonly carrierSlug = "cma-cgm"

  extraFields() {
    return [
      extraField("serviceContract", "CMA CGM service contract"),
      extraField("bookingParty", "Booking party"),
      extraField("vesselVoyage", "Vessel / voyage"),
    ]
  }

  withExtras(extras: Record<string, string>) {
    return new CmaCgmBookingForm({ ...this.snapshot(), extras })
  }

  static fromSnapshot(snapshot: Partial<BookingFormSnapshot>) {
    return new CmaCgmBookingForm(snapshot)
  }
}
