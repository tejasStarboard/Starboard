import type {
  PackCatalog,
  PackFieldCatalog,
  PackFieldType,
  PackObjectCatalog,
} from "@workspace/quotes-kernel"

export const FREIGHT_BOOKING_PACK_ID = "freight"

function field(
  sortOrder: number,
  key: string,
  label: string,
  fieldType: PackFieldType,
  extras: Partial<
    Pick<PackFieldCatalog, "required" | "filterable" | "hidden" | "details">
  > = {}
): PackFieldCatalog {
  return {
    key,
    label,
    fieldType,
    required: extras.required ?? false,
    filterable: extras.filterable ?? false,
    hidden: extras.hidden ?? false,
    sortOrder,
    details: extras.details ?? {},
  }
}

function objectDef(
  sortOrder: number,
  key: string,
  label: string,
  fields: PackFieldCatalog[]
): PackObjectCatalog {
  return { key, label, sortOrder, details: {}, fields }
}

const bookingObject = objectDef(0, "booking", "Booking", [
  field(0, "mode", "Mode", "select", {
    required: true,
    filterable: true,
    details: { path: "details.mode" },
  }),
  field(1, "carrierSlug", "Carrier", "text", {
    required: true,
    filterable: true,
    details: { path: "details.carrierSlug" },
  }),
  field(2, "externalBookingId", "External booking ID", "text", {
    filterable: true,
    details: { path: "details.externalBookingId" },
  }),
  field(3, "externalQuoteId", "External quote ID", "text", {
    filterable: true,
    details: { path: "details.externalQuoteId" },
  }),
])

const cargoObject = objectDef(1, "cargo", "Cargo", [
  field(0, "containerTypes", "Container types", "text", {
    details: { path: "details.form.containerTypes" },
  }),
  field(1, "weight", "Weight", "text", {
    details: { path: "details.form.weight" },
  }),
  field(2, "qty", "Quantity", "number", {
    details: { path: "details.form.qty" },
  }),
  field(3, "cargoDescription", "Cargo description", "text", {
    details: { path: "details.form.cargoDescription" },
  }),
  field(4, "additionalServices", "Additional services", "text", {
    details: { path: "details.form.additionalServices" },
  }),
  field(5, "bookingParty", "Booking party", "text", {
    details: { path: "details.form.bookingParty" },
  }),
  field(6, "shipper", "Shipper", "text", {
    details: { path: "details.form.shipper" },
  }),
])

const carrierObject = objectDef(2, "carrier", "Carrier form", [
  field(0, "extras", "Carrier fields", "text", {
    details: { path: "details.form.extras" },
  }),
])

/** Freight booking objects. Kernel rows stay pack-agnostic; this catalog names the payload. */
export const FREIGHT_BOOKING_PACK_CATALOG: PackCatalog = {
  id: FREIGHT_BOOKING_PACK_ID,
  label: "Freight",
  version: 1,
  details: { product: "starboard" },
  objects: [bookingObject, cargoObject, carrierObject],
  layouts: [
    {
      key: "desk",
      kind: "desk",
      details: {
        sections: [
          { key: "header", objectKey: "booking" },
          { key: "cargo", objectKey: "cargo" },
          { key: "carrier", objectKey: "carrier" },
        ],
      },
    },
  ],
}
