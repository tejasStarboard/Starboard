import { FlagIcon, MapPinIcon } from "@phosphor-icons/react"

import { LocationCombobox } from "@/components/quote/location-combobox"
import { PropertyField } from "@/components/quote/property-field"

type RouteFieldState = {
  value: string
  invalid: boolean
  onBlur: () => void
  onChange: (value: string) => void
}

type QuoteRouteFieldsProps = {
  origin: RouteFieldState
  destination: RouteFieldState
}

export function QuoteRouteFields({
  origin,
  destination,
}: QuoteRouteFieldsProps) {
  return (
    <>
      <PropertyField
        id="origin"
        icon={<MapPinIcon />}
        label="Origin"
        invalid={origin.invalid}
      >
        <LocationCombobox
          id="origin"
          aria-label="Origin"
          aria-invalid={origin.invalid || undefined}
          placeholder="Set origin"
          value={origin.value}
          onBlur={origin.onBlur}
          onValueChange={origin.onChange}
        />
      </PropertyField>
      <PropertyField
        id="destination"
        icon={<FlagIcon />}
        label="Destination"
        invalid={destination.invalid}
      >
        <LocationCombobox
          id="destination"
          aria-label="Destination"
          aria-invalid={destination.invalid || undefined}
          placeholder="Set destination"
          value={destination.value}
          onBlur={destination.onBlur}
          onValueChange={destination.onChange}
        />
      </PropertyField>
    </>
  )
}

export function isFieldInvalid(field: {
  state: { meta: { isTouched: boolean; isValid: boolean } }
}) {
  return field.state.meta.isTouched && !field.state.meta.isValid
}
