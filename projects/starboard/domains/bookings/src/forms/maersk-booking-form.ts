import type { BookingFormSnapshot } from "./abstract-booking-carrier-form"
import { extraField, NamedCarrierForm } from "./carrier-form"

export class MaerskBookingForm extends NamedCarrierForm {
  readonly carrierSlug = "maersk"

  extraFields() {
    return [
      extraField("customerCode", "Maersk customer code"),
      extraField("serviceContract", "Service contract"),
      extraField("vesselVoyage", "Vessel / voyage"),
    ]
  }

  withExtras(extras: Record<string, string>) {
    return new MaerskBookingForm({ ...this.snapshot(), extras })
  }

  static fromSnapshot(snapshot: Partial<BookingFormSnapshot>) {
    return new MaerskBookingForm(snapshot)
  }
}
