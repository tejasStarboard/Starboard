import {
  createCarrierForm,
  type BookingFormSnapshot,
} from "@workspace/bookings"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"

export function CarrierFormFields({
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

  return (
    <div className="flex flex-col gap-3">
      <Field>
        <FieldLabel htmlFor="booking-container-types">
          Container types
        </FieldLabel>
        <Input
          id="booking-container-types"
          disabled={disabled}
          value={form.containerTypes.join(", ")}
          onChange={(event) =>
            onChange({
              ...form,
              containerTypes: event.target.value
                .split(",")
                .map((item) => item.trim())
                .filter(Boolean),
            })
          }
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="booking-weight">Weight</FieldLabel>
        <Input
          id="booking-weight"
          disabled={disabled}
          value={form.weight ?? ""}
          onChange={(event) =>
            onChange({ ...form, weight: event.target.value || null })
          }
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="booking-qty">Qty</FieldLabel>
        <Input
          id="booking-qty"
          disabled={disabled}
          type="number"
          value={form.qty ?? ""}
          onChange={(event) =>
            onChange({
              ...form,
              qty: event.target.value ? Number(event.target.value) : null,
            })
          }
        />
      </Field>
      {carrierForm.extraFields().map((field) => (
        <Field key={field.key}>
          <FieldLabel htmlFor={`booking-extra-${field.key}`}>
            {field.label}
          </FieldLabel>
          <Input
            id={`booking-extra-${field.key}`}
            disabled={disabled}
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
  )
}
