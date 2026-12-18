import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@workspace/ui/components/combobox"
import { useMemo } from "react"

export type FilterOption = {
  value: string
  label: string
}

type FilterComboboxProps = {
  value: string
  options: FilterOption[]
  onValueChange: (value: string) => void
  placeholder?: string
  emptyLabel?: string
  /** When false, omit the empty/all option (e.g. page size). */
  includeEmpty?: boolean
  className?: string
  disabled?: boolean
  "aria-label"?: string
}

export function FilterCombobox({
  value,
  options,
  onValueChange,
  placeholder = "Search…",
  emptyLabel = "All",
  includeEmpty = true,
  className,
  disabled = false,
  "aria-label": ariaLabel,
}: FilterComboboxProps) {
  const items = useMemo(
    () =>
      includeEmpty ? [{ value: "", label: emptyLabel }, ...options] : options,
    [emptyLabel, includeEmpty, options]
  )

  const selected = useMemo(
    () =>
      items.find((item) => item.value === value) ??
      items[0] ?? { value: "", label: emptyLabel },
    [emptyLabel, items, value]
  )

  return (
    <div className={className}>
      <Combobox
        items={items}
        value={selected}
        onValueChange={(next) => {
          onValueChange(next?.value ?? "")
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
        <ComboboxContent className="min-w-64">
          <ComboboxEmpty>No matches.</ComboboxEmpty>
          <ComboboxList>
            {(item: FilterOption) => (
              <ComboboxItem key={item.value || "all"} value={item}>
                <span className="truncate">{item.label}</span>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  )
}
