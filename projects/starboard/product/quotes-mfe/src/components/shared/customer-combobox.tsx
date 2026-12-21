import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@workspace/ui/components/combobox"
import { useMemo, useState } from "react"

export type CustomerOption = {
  value: string
  label: string
}

type CustomerComboboxProps = {
  value: string
  options: CustomerOption[]
  onValueChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  className?: string
  "aria-label"?: string
}

export function CustomerCombobox({
  value,
  options,
  onValueChange,
  placeholder = "Select customer",
  disabled = false,
  className,
  "aria-label": ariaLabel,
}: CustomerComboboxProps) {
  const [query, setQuery] = useState("")

  const items = useMemo(() => {
    const byValue = new Map<string, CustomerOption>()
    for (const option of options) {
      const label = option.label.trim()
      const optionValue = option.value.trim() || label
      if (!label) continue
      byValue.set(optionValue, { value: optionValue, label })
    }
    const current = value.trim()
    if (
      current &&
      ![...byValue.values()].some(
        (item) => item.value === current || item.label === current
      )
    ) {
      byValue.set(current, { value: current, label: current })
    }
    const typed = query.trim()
    if (
      typed &&
      ![...byValue.values()].some(
        (item) => item.label.toLowerCase() === typed.toLowerCase()
      )
    ) {
      byValue.set(typed, { value: typed, label: typed })
    }
    return [...byValue.values()].sort((a, b) => a.label.localeCompare(b.label))
  }, [options, query, value])

  const selected = useMemo(() => {
    const current = value.trim()
    if (!current) return null
    return (
      items.find(
        (item) => item.value === current || item.label === current
      ) ?? {
        value: current,
        label: current,
      }
    )
  }, [items, value])

  return (
    <div className={className}>
      <Combobox
        items={items}
        value={selected}
        onValueChange={(next) => {
          onValueChange(next?.value ?? "")
          setQuery("")
        }}
        onInputValueChange={(next) => {
          setQuery(next)
        }}
        itemToStringLabel={(item) => item?.label ?? ""}
        itemToStringValue={(item) => item?.label ?? ""}
        isItemEqualToValue={(a, b) => a.value === b.value}
        disabled={disabled}
      >
        <ComboboxInput
          placeholder={placeholder}
          showClear={Boolean(value)}
          disabled={disabled}
          aria-label={ariaLabel}
          className="w-full"
        />
        <ComboboxContent align="end" className="min-w-56">
          <ComboboxEmpty>Type a customer name.</ComboboxEmpty>
          <ComboboxList>
            {(item: CustomerOption) => (
              <ComboboxItem key={item.value} value={item}>
                <span className="truncate">{item.label}</span>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  )
}
