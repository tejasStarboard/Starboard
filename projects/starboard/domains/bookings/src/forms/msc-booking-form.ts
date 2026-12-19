import type { BookingFormSnapshot } from "./abstract-booking-carrier-form"
import { extraField, NamedCarrierForm } from "./carrier-form"

export class MscBookingForm extends NamedCarrierForm {
  readonly carrierSlug = "msc"

  extraFields() {
    return [
      extraField("bookingOffice", "MSC booking office"),
      extraField("contractNumber", "Contract number"),
      extraField("vesselVoyage", "Vessel / voyage"),
    ]
  }

  withExtras(extras: Record<string, string>) {
    return new MscBookingForm({ ...this.snapshot(), extras })
  }

  static fromSnapshot(snapshot: Partial<BookingFormSnapshot>) {
    return new MscBookingForm(snapshot)
  }
}
