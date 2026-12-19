import {
  AbstractBookingCarrierForm,
  type BookingFormField,
  type BookingFormSnapshot,
} from "./abstract-booking-carrier-form"

export abstract class NamedCarrierForm extends AbstractBookingCarrierForm {
  protected extraValues: Record<string, string>

  constructor(input?: Partial<BookingFormSnapshot>) {
    super(input)
    this.extraValues = { ...(input?.extras ?? {}) }
  }

  extras(): Record<string, string> {
    const values: Record<string, string> = {}
    for (const field of this.extraFields()) {
      values[field.key] = this.extraValues[field.key] ?? ""
    }
    return values
  }
}

export function extraField(
  key: string,
  label: string,
  kind: BookingFormField["kind"] = "text"
): BookingFormField {
  return { key, label, kind }
}
