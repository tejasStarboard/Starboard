import type { BookingFormSnapshot } from "./abstract-booking-carrier-form"
import { extraField, NamedCarrierForm } from "./carrier-form"

export class HapagLloydBookingForm extends NamedCarrierForm {
  readonly carrierSlug = "hapag-lloyd"

  extraFields() {
    return [
      extraField("quotationNumber", "Hapag-Lloyd quotation"),
      extraField("mrNumber", "MR number"),
      extraField("vesselVoyage", "Vessel / voyage"),
    ]
  }

  withExtras(extras: Record<string, string>) {
    return new HapagLloydBookingForm({ ...this.snapshot(), extras })
  }

  static fromSnapshot(snapshot: Partial<BookingFormSnapshot>) {
    return new HapagLloydBookingForm(snapshot)
  }
}
