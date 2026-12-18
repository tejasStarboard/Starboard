import { XIcon } from "@phosphor-icons/react"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@workspace/ui/components/combobox"
import { cn } from "@workspace/ui/lib/utils"
import { useMemo, useState } from "react"

export type EventTypeOption = {
  value: string
  label: string
}

type EventTypeComboboxProps = {
  value: string[]
  options: EventTypeOption[]
  onValueChange: (value: string[]) => void
  placeholder?: string
  disabled?: boolean
  className?: string
  "aria-label"?: string
}

export function EventTypeCombobox({
  value,
  options,
  onValueChange,
  placeholder = "Filter by type",
  disabled = false,
  className,
  "aria-label": ariaLabel,
}: EventTypeComboboxProps) {
  const [query, setQuery] = useState("")
  const selectedSet = useMemo(() => new Set(value), [value])
  const labelByValue = useMemo(
    () => new Map(options.map((option) => [option.value, option.label])),
    [options],
  )

  const items = useMemo(() => {
    const q = query.trim().toLowerCase()
    return options
      .filter((option) => !selectedSet.has(option.value))
      .filter((option) => {
        if (!q) return true
        return (
          option.label.toLowerCase().includes(q) ||
          option.value.toLowerCase().includes(q)
        )
      })
      .sort((a, b) => a.label.localeCompare(b.label))
  }, [options, query, selectedSet])

  function addType(next: string) {
    if (!next || selectedSet.has(next)) {
      setQuery("")
      return
    }
    onValueChange([...value, next])
    setQuery("")
  }

  function removeType(next: string) {
    onValueChange(value.filter((item) => item !== next))
  }

  return (
    <div className={cn("flex w-full flex-col gap-1.5", className)}>
      {value.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {value.map((item) => (
            <Badge
              key={item}
              variant="secondary"
              className="gap-1 pr-1 font-normal"
            >
              <span className="max-w-28 truncate">
                {labelByValue.get(item) ?? item}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                disabled={disabled}
                className="size-4 text-muted-foreground hover:text-foreground"
                aria-label={`Remove ${labelByValue.get(item) ?? item}`}
                onClick={() => removeType(item)}
              >
                <XIcon className="size-3" />
              </Button>
            </Badge>
          ))}
        </div>
      ) : null}

      <Combobox
        items={items}
        value={null}
        onValueChange={(next) => {
          if (!next) return
          addType(next.value)
        }}
        onInputValueChange={(next) => {
          setQuery(next)
        }}
        itemToStringLabel={(item) => item?.label ?? ""}
        itemToStringValue={(item) => item?.value ?? ""}
        isItemEqualToValue={(a, b) => a.value === b.value}
        disabled={disabled}
        inputValue={query}
      >
        <ComboboxInput
          placeholder={placeholder}
          showClear={Boolean(query)}
          disabled={disabled}
          aria-label={ariaLabel}
          className="w-full"
        />
        <ComboboxContent align="start" className="min-w-56">
          <ComboboxEmpty>No matching types.</ComboboxEmpty>
          <ComboboxList>
            {(item: EventTypeOption) => (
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
