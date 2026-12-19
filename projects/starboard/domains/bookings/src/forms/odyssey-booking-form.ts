import type { BookingFormSnapshot } from "./abstract-booking-carrier-form"
import { extraField, NamedCarrierForm } from "./carrier-form"

export class OdysseyBookingForm extends NamedCarrierForm {
  readonly carrierSlug = "odyssey"

  extraFields() {
    return [
      extraField("cfs", "Odyssey CFS"),
      extraField("consolWeek", "Consol week"),
      extraField("pieces", "Pieces", "number"),
    ]
  }

  withExtras(extras: Record<string, string>) {
    return new OdysseyBookingForm({ ...this.snapshot(), extras })
  }

  static fromSnapshot(snapshot: Partial<BookingFormSnapshot>) {
    return new OdysseyBookingForm(snapshot)
  }
}
