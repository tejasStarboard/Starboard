import { PlusIcon, XIcon } from "@phosphor-icons/react"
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

export type LabelOption = {
  value: string
  label: string
}

type LabelComboboxProps = {
  value: string[]
  suggestions?: string[]
  onValueChange: (value: string[]) => void
  placeholder?: string
  disabled?: boolean
  className?: string
  "aria-label"?: string
}

function normalizeLabel(raw: string): string {
  return raw.trim().replace(/\s+/g, " ")
}

export function LabelCombobox({
  value,
  suggestions = [],
  onValueChange,
  placeholder = "Search or add label",
  disabled = false,
  className,
  "aria-label": ariaLabel,
}: LabelComboboxProps) {
  const [query, setQuery] = useState("")
  const selected = useMemo(
    () => value.map(normalizeLabel).filter(Boolean),
    [value]
  )
  const selectedSet = useMemo(
    () => new Set(selected.map((label) => label.toLowerCase())),
    [selected]
  )

  const items = useMemo(() => {
    const byKey = new Map<string, LabelOption>()
    for (const suggestion of suggestions) {
      const label = normalizeLabel(suggestion)
      if (!label) continue
      const key = label.toLowerCase()
      if (selectedSet.has(key)) continue
      byKey.set(key, { value: label, label })
    }
    const typed = normalizeLabel(query)
    if (typed && !selectedSet.has(typed.toLowerCase())) {
      const existing = byKey.get(typed.toLowerCase())
      byKey.set(typed.toLowerCase(), {
        value: typed,
        label: existing ? typed : `Create “${typed}”`,
      })
    }
    return [...byKey.values()].sort((a, b) => {
      const aCreate = a.label.startsWith("Create ")
      const bCreate = b.label.startsWith("Create ")
      if (aCreate !== bCreate) return aCreate ? 1 : -1
      return a.value.localeCompare(b.value)
    })
  }, [query, selectedSet, suggestions])

  function addLabel(raw: string) {
    const label = normalizeLabel(raw)
    if (!label) return
    if (selectedSet.has(label.toLowerCase())) {
      setQuery("")
      return
    }
    onValueChange([...selected, label])
    setQuery("")
  }

  function removeLabel(label: string) {
    onValueChange(selected.filter((item) => item !== label))
  }

  return (
    <div className={cn("flex w-full flex-col items-end gap-1.5", className)}>
      {selected.length > 0 ? (
        <div className="flex flex-wrap justify-end gap-1">
          {selected.map((label) => (
            <Badge
              key={label}
              variant="secondary"
              className="gap-1 pr-1 font-normal"
            >
              <span className="max-w-28 truncate">{label}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                disabled={disabled}
                className="size-4 text-muted-foreground hover:text-foreground"
                aria-label={`Remove ${label}`}
                onClick={() => removeLabel(label)}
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
          addLabel(next.value)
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
          onKeyDown={(event) => {
            if (event.key !== "Enter") return
            const typed = normalizeLabel(query)
            if (!typed) return
            event.preventDefault()
            addLabel(typed)
          }}
        />
        <ComboboxContent align="end" className="min-w-56">
          <ComboboxEmpty>Type to create a label.</ComboboxEmpty>
          <ComboboxList>
            {(item: LabelOption) => {
              const isCreate = item.label.startsWith("Create ")
              return (
                <ComboboxItem key={item.value} value={item}>
                  {isCreate ? (
                    <PlusIcon className="size-3.5 text-muted-foreground" />
                  ) : null}
                  <span className="truncate">{item.label}</span>
                </ComboboxItem>
              )
            }}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  )
}
