import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@workspace/ui/components/combobox"

import {
  useLocationCombobox,
  type LocationOption,
} from "@/hooks/use-location-combobox"

type LocationComboboxProps = {
  value: string
  onValueChange: (value: string) => void
  onBlur?: () => void
  placeholder?: string
  disabled?: boolean
  "aria-label"?: string
  "aria-invalid"?: boolean
  id?: string
}

export function LocationCombobox({
  value,
  onValueChange,
  onBlur,
  placeholder = "Search port or UNLOCODE…",
  disabled = false,
  "aria-label": ariaLabel,
  "aria-invalid": ariaInvalid,
  id,
}: LocationComboboxProps) {
  const combobox = useLocationCombobox(value)

  return (
    <Combobox
      items={combobox.items}
      value={combobox.selected}
      filter={null}
      onValueChange={(next) => {
        onValueChange(next?.value ?? "")
      }}
      onInputValueChange={(next) => {
        combobox.setQuery(next)
      }}
      itemToStringLabel={(item) => item?.label ?? ""}
      itemToStringValue={(item) => item?.label ?? ""}
      isItemEqualToValue={(a, b) => a.value === b.value}
      disabled={disabled}
    >
      <ComboboxInput
        id={id}
        placeholder={combobox.loading ? "Searching…" : placeholder}
        showTrigger={false}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-invalid={ariaInvalid}
        onBlur={onBlur}
      />
      {/* Wider than its field, so port names can be read. */}
      <ComboboxContent align="end" className="min-w-64">
        <ComboboxEmpty>
          {combobox.loading ? "Searching…" : "No locations found."}
        </ComboboxEmpty>
        <ComboboxList>
          {(item: LocationOption) => (
            <ComboboxItem key={item.value} value={item}>
              <span className="flex min-w-0 flex-col">
                <span className="truncate">{item.name}</span>
                <span className="truncate font-mono text-muted-foreground">
                  {item.code}
                </span>
              </span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
