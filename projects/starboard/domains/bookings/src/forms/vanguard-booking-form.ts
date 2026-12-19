import type { BookingFormSnapshot } from "./abstract-booking-carrier-form"
import { extraField, NamedCarrierForm } from "./carrier-form"

export class VanguardBookingForm extends NamedCarrierForm {
  readonly carrierSlug = "vanguard-logistics"

  extraFields() {
    return [
      extraField("consolRef", "Vanguard consol ref"),
      extraField("cfs", "Origin CFS"),
      extraField("pieces", "Pieces", "number"),
    ]
  }

  withExtras(extras: Record<string, string>) {
    return new VanguardBookingForm({ ...this.snapshot(), extras })
  }

  static fromSnapshot(snapshot: Partial<BookingFormSnapshot>) {
    return new VanguardBookingForm(snapshot)
  }
}
