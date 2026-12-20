import { asParty, emptyParty, type BookingPartyDetails } from "../booking-form"

export type BookingFormField = {
  key: string
  label: string
  kind: "text" | "number"
}

export type BookingFormSnapshot = {
  containerTypes: string[]
  weight: string | null
  qty: number | null
  extras: Record<string, string>
  cargoDescription: string | null
  additionalServices: string | null
  bookingParty: BookingPartyDetails
  shipper: BookingPartyDetails
}

export abstract class AbstractBookingCarrierForm {
  containerTypes: string[]
  weight: string | null
  qty: number | null
  cargoDescription: string | null
  additionalServices: string | null
  bookingParty: BookingPartyDetails
  shipper: BookingPartyDetails

  constructor(input?: Partial<BookingFormSnapshot>) {
    this.containerTypes = input?.containerTypes ?? []
    this.weight = input?.weight ?? null
    this.qty = input?.qty ?? null
    this.cargoDescription = input?.cargoDescription?.trim() || null
    this.additionalServices = input?.additionalServices?.trim() || null
    this.bookingParty = asParty(input?.bookingParty)
    this.shipper = asParty(input?.shipper)
  }

  abstract readonly carrierSlug: string
  abstract extraFields(): BookingFormField[]
  abstract extras(): Record<string, string>
  abstract withExtras(
    extras: Record<string, string>
  ): AbstractBookingCarrierForm

  snapshot(): BookingFormSnapshot {
    return {
      containerTypes: this.containerTypes,
      weight: this.weight,
      qty: this.qty,
      extras: this.extras(),
      cargoDescription: this.cargoDescription,
      additionalServices: this.additionalServices,
      bookingParty: this.bookingParty,
      shipper: this.shipper,
    }
  }
}

export class UnlistedCarrierForm extends AbstractBookingCarrierForm {
  readonly carrierSlug: string
  carrierName: string

  constructor(
    carrierSlug: string,
    input?: Partial<BookingFormSnapshot> & { carrierName?: string }
  ) {
    super(input)
    this.carrierSlug = carrierSlug
    this.carrierName = input?.carrierName ?? input?.extras?.carrierName ?? ""
  }

  extraFields(): BookingFormField[] {
    return [{ key: "carrierName", label: "Carrier name", kind: "text" }]
  }

  extras(): Record<string, string> {
    return { carrierName: this.carrierName }
  }

  withExtras(extras: Record<string, string>): AbstractBookingCarrierForm {
    return new UnlistedCarrierForm(this.carrierSlug, {
      ...this.snapshot(),
      extras,
      carrierName: extras.carrierName ?? "",
    })
  }
}

export { emptyParty }
