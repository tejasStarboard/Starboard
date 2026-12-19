import type { BookingFormSnapshot } from "./abstract-booking-carrier-form"
import { extraField, NamedCarrierForm } from "./carrier-form"

export class OneBookingForm extends NamedCarrierForm {
  readonly carrierSlug = "one"

  extraFields() {
    return [
      extraField("bookingParty", "ONE booking party"),
      extraField("contractNumber", "Contract number"),
      extraField("vesselVoyage", "Vessel / voyage"),
    ]
  }

  withExtras(extras: Record<string, string>) {
    return new OneBookingForm({ ...this.snapshot(), extras })
  }

  static fromSnapshot(snapshot: Partial<BookingFormSnapshot>) {
    return new OneBookingForm(snapshot)
  }
}
