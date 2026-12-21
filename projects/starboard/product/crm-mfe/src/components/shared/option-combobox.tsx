import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@workspace/ui/components/combobox"
import { useEffect, useMemo, useState } from "react"

export type OptionComboboxItem = {
  value: string
  label: string
}

export function OptionCombobox({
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
  options: OptionComboboxItem[]
  onValueChange: (value: string) => void
  placeholder: string
  emptyLabel: string
  allowCustom?: boolean
  disabled?: boolean
  "aria-label"?: string
}) {
  const [inputValue, setInputValue] = useState(value)

  const items = useMemo(() => {
    const byValue = new Map<string, OptionComboboxItem>()
    for (const option of options) {
      const label = option.label.trim()
      if (!label) continue
      byValue.set(option.value, { value: option.value, label })
    }
    const current = value.trim()
    if (current && !byValue.has(current)) {
      const byLabel = [...byValue.values()].find(
        (item) => item.label === current
      )
      if (!byLabel) byValue.set(current, { value: current, label: current })
    }
    const typed = inputValue.trim()
    const selectedLabel =
      [...byValue.values()].find(
        (item) => item.value === current || item.label === current
      )?.label ?? current
    const browsing =
      !typed ||
      typed.toLowerCase() === selectedLabel.toLowerCase() ||
      typed === current
    const needle = typed.toLowerCase()
    const matches = [...byValue.values()].filter((item) =>
      browsing ? true : item.label.toLowerCase().includes(needle)
    )
    if (
      allowCustom &&
      typed &&
      !matches.some((item) => item.label.toLowerCase() === needle)
    ) {
      matches.push({ value: typed, label: typed })
    }
    return matches
  }, [allowCustom, inputValue, options, value])

  const selected = useMemo(() => {
    const current = value.trim()
    if (!current) return null
    const match = options.find(
      (item) => item.value === current || item.label.trim() === current
    )
    if (match) {
      const label = match.label.trim()
      return { value: match.value, label: label || match.value }
    }
    return { value: current, label: current }
  }, [options, value])

  useEffect(() => {
    setInputValue(selected?.label ?? "")
  }, [selected?.label, selected?.value])

  return (
    <Combobox
      items={items}
      value={selected}
      filter={null}
      inputValue={inputValue}
      onValueChange={(next) => {
        onValueChange(next?.value ?? "")
        setInputValue(next?.label ?? "")
      }}
      onInputValueChange={setInputValue}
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
          {(item: OptionComboboxItem) => (
            <ComboboxItem key={item.value} value={item}>
              <span className="truncate">{item.label}</span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
