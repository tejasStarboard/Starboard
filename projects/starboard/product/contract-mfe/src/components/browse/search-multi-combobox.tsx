import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
} from "@workspace/ui/components/combobox"
import { useMemo, useState } from "react"

export type SearchMultiOption = {
  value: string
  label: string
}

export function SearchMultiCombobox({
  value,
  options,
  onValueChange,
  placeholder,
  emptyLabel,
  disabled = false,
  "aria-label": ariaLabel,
}: {
  value: string[]
  options: SearchMultiOption[]
  onValueChange: (value: string[]) => void
  placeholder: string
  emptyLabel: string
  disabled?: boolean
  "aria-label"?: string
}) {
  const [query, setQuery] = useState("")

  const items = useMemo(() => {
    const byValue = new Map<string, SearchMultiOption>()
    for (const option of options) {
      byValue.set(option.value, option)
    }
    for (const selected of value) {
      if (!byValue.has(selected)) {
        byValue.set(selected, { value: selected, label: selected })
      }
    }
    const needle = query.trim().toLowerCase()
    return [...byValue.values()].filter((item) =>
      needle ? item.label.toLowerCase().includes(needle) : true
    )
  }, [options, query, value])

  const selected = useMemo(
    () =>
      value.map(
        (item) =>
          options.find((option) => option.value === item) ?? {
            value: item,
            label: item,
          }
      ),
    [options, value]
  )

  return (
    <Combobox
      items={items}
      multiple
      value={selected}
      filter={null}
      onValueChange={(next) => {
        onValueChange((next ?? []).map((item) => item.value))
        setQuery("")
      }}
      onInputValueChange={setQuery}
      itemToStringLabel={(item) => item?.label ?? ""}
      itemToStringValue={(item) => item?.value ?? ""}
      isItemEqualToValue={(a, b) => a.value === b.value}
      disabled={disabled}
    >
      <ComboboxChips className="w-full" aria-label={ariaLabel}>
        <ComboboxValue>
          {selected.map((item) => (
            <ComboboxChip key={item.value}>{item.label}</ComboboxChip>
          ))}
        </ComboboxValue>
        <ComboboxChipsInput
          placeholder={selected.length > 0 ? "" : placeholder}
          disabled={disabled}
        />
      </ComboboxChips>
      <ComboboxContent className="min-w-56">
        <ComboboxEmpty>{emptyLabel}</ComboboxEmpty>
        <ComboboxList>
          {(item: SearchMultiOption) => (
            <ComboboxItem key={item.value} value={item}>
              <span className="truncate">{item.label}</span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
