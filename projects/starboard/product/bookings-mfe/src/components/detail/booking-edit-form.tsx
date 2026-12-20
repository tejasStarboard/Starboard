import {
  createCarrierForm,
  type BookingFormSnapshot,
  type BookingPartyDetails,
} from "@workspace/bookings"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"

import {
  BookingFact,
  BookingFactList,
} from "@/components/detail/booking-readonly"
import { partySummary } from "@/lib/booking-display"

function PartyFields({
  idPrefix,
  legend,
  party,
  disabled,
  onChange,
}: {
  idPrefix: string
  legend: string
  party: BookingPartyDetails
  disabled: boolean
  onChange: (party: BookingPartyDetails) => void
}) {
  if (disabled) {
    return (
      <BookingFactList>
        <BookingFact label={legend} value={partySummary(party) || "—"} />
      </BookingFactList>
    )
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field>
        <FieldLabel htmlFor={`${idPrefix}-name`}>Name</FieldLabel>
        <Input
          id={`${idPrefix}-name`}
          value={party.name}
          onChange={(event) => onChange({ ...party, name: event.target.value })}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${idPrefix}-email`}>Email</FieldLabel>
        <Input
          id={`${idPrefix}-email`}
          type="email"
          value={party.email}
          onChange={(event) =>
            onChange({ ...party, email: event.target.value })
          }
        />
      </Field>
      <Field className="sm:col-span-2">
        <FieldLabel htmlFor={`${idPrefix}-address`}>Address</FieldLabel>
        <Textarea
          id={`${idPrefix}-address`}
          value={party.address}
          onChange={(event) =>
            onChange({ ...party, address: event.target.value })
          }
        />
      </Field>
    </div>
  )
}

export function BookingEditForm({
  carrierSlug,
  form,
  disabled,
  onChange,
}: {
  carrierSlug: string
  form: BookingFormSnapshot
  disabled: boolean
  onChange: (form: BookingFormSnapshot) => void
}) {
  const carrierForm = createCarrierForm(carrierSlug, form)
  const extras = carrierForm.extras()
  const carrierFields = carrierForm
    .extraFields()
    .filter((field) => field.key !== "pieces" && field.key !== "bookingParty")

  if (disabled) {
    return (
      <div className="flex flex-col gap-5">
        <BookingFactList>
          <BookingFact label="Weight" value={form.weight?.trim() || "—"} />
          <BookingFact
            label="Cargo description"
            value={form.cargoDescription?.trim() || "—"}
          />
          <BookingFact
            label="Additional services"
            value={form.additionalServices?.trim() || "—"}
          />
          {carrierFields.map((field) => (
            <BookingFact
              key={field.key}
              label={field.label}
              value={extras[field.key]?.trim() || "—"}
            />
          ))}
        </BookingFactList>
        <PartyFields
          idPrefix="booking-party"
          legend="Booking party"
          party={form.bookingParty}
          disabled
          onChange={() => undefined}
        />
        <PartyFields
          idPrefix="booking-shipper"
          legend="Shipper"
          party={form.shipper}
          disabled
          onChange={() => undefined}
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <h3 className="text-base font-medium">Shipment</h3>
        <Field>
          <FieldLabel htmlFor="booking-weight">Weight</FieldLabel>
          <Input
            id="booking-weight"
            value={form.weight ?? ""}
            onChange={(event) =>
              onChange({ ...form, weight: event.target.value || null })
            }
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="booking-cargo-description">
            Cargo description
          </FieldLabel>
          <Textarea
            id="booking-cargo-description"
            value={form.cargoDescription ?? ""}
            onChange={(event) =>
              onChange({
                ...form,
                cargoDescription: event.target.value || null,
              })
            }
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="booking-additional-services">
            Additional services
          </FieldLabel>
          <Textarea
            id="booking-additional-services"
            value={form.additionalServices ?? ""}
            onChange={(event) =>
              onChange({
                ...form,
                additionalServices: event.target.value || null,
              })
            }
          />
        </Field>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-base font-medium">Booking party</h3>
        <PartyFields
          idPrefix="booking-party"
          legend="Booking party"
          party={form.bookingParty}
          disabled={false}
          onChange={(bookingParty) =>
            onChange({
              ...form,
              bookingParty,
              extras: {
                ...extras,
                ...(carrierForm
                  .extraFields()
                  .some((field) => field.key === "bookingParty")
                  ? { bookingParty: bookingParty.name }
                  : {}),
              },
            })
          }
        />
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-base font-medium">Shipper</h3>
        <PartyFields
          idPrefix="booking-shipper"
          legend="Shipper"
          party={form.shipper}
          disabled={false}
          onChange={(shipper) => onChange({ ...form, shipper })}
        />
      </div>

      {carrierFields.length > 0 ? (
        <div className="flex flex-col gap-3">
          <h3 className="text-base font-medium">Carrier</h3>
          {carrierFields.map((field) => (
            <Field key={field.key}>
              <FieldLabel htmlFor={`booking-extra-${field.key}`}>
                {field.label}
              </FieldLabel>
              <Input
                id={`booking-extra-${field.key}`}
                type={field.kind === "number" ? "number" : "text"}
                value={extras[field.key] ?? ""}
                onChange={(event) =>
                  onChange({
                    ...form,
                    extras: { ...extras, [field.key]: event.target.value },
                  })
                }
              />
            </Field>
          ))}
        </div>
      ) : null}
    </div>
  )
}
