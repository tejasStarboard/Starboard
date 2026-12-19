import type { BookingFormSnapshot } from "./abstract-booking-carrier-form"
import { extraField, NamedCarrierForm } from "./carrier-form"

export class EcuWorldwideBookingForm extends NamedCarrierForm {
  readonly carrierSlug = "ecu-worldwide"

  extraFields() {
    return [
      extraField("warehouse", "ECU warehouse"),
      extraField("cfsCutoff", "CFS cutoff"),
      extraField("pieces", "Pieces", "number"),
    ]
  }

  withExtras(extras: Record<string, string>) {
    return new EcuWorldwideBookingForm({ ...this.snapshot(), extras })
  }

  static fromSnapshot(snapshot: Partial<BookingFormSnapshot>) {
    return new EcuWorldwideBookingForm(snapshot)
  }
}
