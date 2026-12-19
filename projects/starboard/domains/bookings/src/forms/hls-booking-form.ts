import type { BookingFormSnapshot } from "./abstract-booking-carrier-form"
import { extraField, NamedCarrierForm } from "./carrier-form"

export class HlsBookingForm extends NamedCarrierForm {
  readonly carrierSlug = "hls"

  extraFields() {
    return [
      extraField("contractApiRef", "HLS contract API ref"),
      extraField("allocationId", "Allocation id"),
      extraField("vesselVoyage", "Vessel / voyage"),
    ]
  }

  withExtras(extras: Record<string, string>) {
    return new HlsBookingForm({ ...this.snapshot(), extras })
  }

  static fromSnapshot(snapshot: Partial<BookingFormSnapshot>) {
    return new HlsBookingForm(snapshot)
  }
}
