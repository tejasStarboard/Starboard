import { PathIcon } from "@phosphor-icons/react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

import {
  FREIGHT_MODE_LABELS,
  FREIGHT_MODES,
  isFreightMode,
  type FreightMode,
} from "@/carriers/modes"
import { PropertyField } from "@/components/quote/property-field"

const MODE_ITEMS = FREIGHT_MODES.map((mode) => ({
  value: mode,
  label: FREIGHT_MODE_LABELS[mode],
}))

export function ModeField({
  mode,
  onModeChange,
}: {
  mode: FreightMode
  onModeChange: (mode: FreightMode) => void
}) {
  return (
    <PropertyField id="mode" icon={<PathIcon />} label="Mode">
      <Select
        items={MODE_ITEMS}
        value={mode}
        onValueChange={(value) => {
          if (isFreightMode(value)) onModeChange(value)
        }}
      >
        <SelectTrigger id="mode">
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="end" alignItemWithTrigger={false}>
          {MODE_ITEMS.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </PropertyField>
  )
}
