import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@workspace/ui/components/combobox"
import { useEffect, useMemo, useState } from "react"

import {
  searchLocations,
  type LocationOption,
  type LocationRecord,
} from "@/lib/quotes-api"

type LocationComboboxProps = {
  value: string
  onValueChange: (value: string) => void
  placeholder?: string
  className?: string
  disabled?: boolean
  "aria-label"?: string
}

function toOption(location: LocationRecord): LocationOption {
  return {
    value: location.code,
    label: location.name,
    code: location.code,
    name: location.name,
  }
}

export function LocationCombobox({
  value,
  onValueChange,
  placeholder = "Search location or UNLOCODE…",
  className,
  disabled = false,
  "aria-label": ariaLabel,
}: LocationComboboxProps) {
  const [query, setQuery] = useState("")
  const [items, setItems] = useState<LocationOption[]>([])
  const [resolved, setResolved] = useState<LocationOption | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let cancelled = false
    const handle = window.setTimeout(() => {
      setLoading(true)
      void searchLocations(query)
        .then((locations) => {
          if (cancelled) return
          setItems(locations.map(toOption))
        })
        .catch(() => {
          if (!cancelled) setItems([])
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }, 200)
    return () => {
      cancelled = true
      window.clearTimeout(handle)
    }
  }, [query])

  useEffect(() => {
    if (!value) {
      setResolved(null)
      return
    }
    const hit = items.find((item) => item.value === value)
    if (hit) {
      setResolved(hit)
      return
    }
    let cancelled = false
    void searchLocations(value, 5).then((locations) => {
      if (cancelled) return
      const match =
        locations.find((location) => location.code === value) ?? locations[0]
      setResolved(match ? toOption(match) : null)
    })
    return () => {
      cancelled = true
    }
  }, [items, value])

  const selected = useMemo(() => {
    if (!value) return null
    return (
      items.find((item) => item.value === value) ??
      resolved ?? {
        value,
        label: value,
        code: value,
        name: value,
      }
    )
  }, [items, resolved, value])

  return (
    <div className={className}>
      <Combobox
        items={items}
        value={selected}
        filter={null}
        onValueChange={(next) => {
          onValueChange(next?.value ?? "")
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
          placeholder={loading ? "Searching…" : placeholder}
          showClear={Boolean(value)}
          disabled={disabled}
          aria-label={ariaLabel}
          className="w-full"
        />
        <ComboboxContent>
          <ComboboxEmpty>
            {loading ? "Searching…" : "No locations found."}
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
    </div>
  )
}
