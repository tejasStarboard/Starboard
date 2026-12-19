import type { BookingFormSnapshot } from "./abstract-booking-carrier-form"
import { extraField, NamedCarrierForm } from "./carrier-form"

export class OoclBookingForm extends NamedCarrierForm {
  readonly carrierSlug = "oocl"

  extraFields() {
    return [
      extraField("rateReference", "OOCL rate reference"),
      extraField("bookingParty", "Booking party"),
      extraField("vesselVoyage", "Vessel / voyage"),
    ]
  }

  withExtras(extras: Record<string, string>) {
    return new OoclBookingForm({ ...this.snapshot(), extras })
  }

  static fromSnapshot(snapshot: Partial<BookingFormSnapshot>) {
    return new OoclBookingForm(snapshot)
  }
}
