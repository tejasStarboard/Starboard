import { Input } from "@workspace/ui/components/input"
import type { ReactNode } from "react"

import { PropertyField } from "@/components/quote/property-field"

type NumberFieldProps = {
  id: string
  icon: ReactNode
  label: string
  value: number
  invalid: boolean
  onBlur: () => void
  onChange: (value: number) => void
}

export function QuoteNumberField({
  id,
  icon,
  label,
  value,
  invalid,
  onBlur,
  onChange,
}: NumberFieldProps) {
  return (
    <PropertyField id={id} icon={icon} label={label} invalid={invalid}>
      <Input
        id={id}
        type="number"
        min={0}
        step="any"
        inputMode="decimal"
        aria-invalid={invalid || undefined}
        value={Number.isFinite(value) ? value : ""}
        onBlur={onBlur}
        onChange={(event) => {
          const next = event.target.value
          onChange(next === "" ? Number.NaN : Number(next))
        }}
      />
    </PropertyField>
  )
}
