import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@workspace/ui/components/combobox"
import { useMemo, useState } from "react"

export type SearchComboboxOption = {
  value: string
  label: string
}

export function SearchCombobox({
  value,
  options,
  onValueChange,
  placeholder,
  emptyLabel,
  allowCustom = false,
  disabled = false,
  "aria-label": ariaLabel,
}: {
  value: string
  options: SearchComboboxOption[]
  onValueChange: (value: string) => void
  placeholder: string
  emptyLabel: string
  allowCustom?: boolean
  disabled?: boolean
  "aria-label"?: string
}) {
  const [query, setQuery] = useState("")

  const items = useMemo(() => {
    const byValue = new Map<string, SearchComboboxOption>()
    for (const option of options) {
      const label = option.label.trim()
      if (!label) continue
      byValue.set(option.value, { value: option.value, label })
    }
    const current = value.trim()
    if (
      current &&
      ![...byValue.values()].some((item) => item.label === current)
    ) {
      byValue.set(current, { value: current, label: current })
    }
    const typed = query.trim()
    const browsing = !typed || typed.toLowerCase() === current.toLowerCase()
    const needle = typed.toLowerCase()
    const matches = [...byValue.values()].filter((item) =>
      browsing ? true : item.label.toLowerCase().includes(needle)
    )
    if (
      allowCustom &&
      typed &&
      !matches.some((item) => item.label.toLowerCase() === needle) &&
      typed.toLowerCase() !== current.toLowerCase()
    ) {
      matches.push({ value: typed, label: typed })
    }
    if (current && !matches.some((item) => item.label === current)) {
      const selectedItem = [...byValue.values()].find(
        (item) => item.label === current
      ) ?? { value: current, label: current }
      matches.unshift(selectedItem)
    }
    return matches
  }, [allowCustom, options, query, value])

  const selected = useMemo(() => {
    const current = value.trim()
    if (!current) return null
    return (
      items.find(
        (item) => item.label === current || item.value === current
      ) ?? {
        value: current,
        label: current,
      }
    )
  }, [items, value])

  return (
    <Combobox
      items={items}
      value={selected}
      filter={null}
      onValueChange={(next) => {
        onValueChange(next?.label ?? "")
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
      <ComboboxContent className="min-w-56">
        <ComboboxEmpty>{emptyLabel}</ComboboxEmpty>
        <ComboboxList>
          {(item: SearchComboboxOption) => (
            <ComboboxItem key={item.value} value={item}>
              <span className="truncate">{item.label}</span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
