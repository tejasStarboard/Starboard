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
  autocompletePlaces,
  getPlaceDetails,
  type PlaceAddress,
  type PlacePrediction,
} from "@/lib/geodata-api"

type AddressOption = {
  value: string
  label: string
  prediction: PlacePrediction
}

type AddressComboboxProps = {
  value: string
  onValueChange: (address: PlaceAddress | null, display: string) => void
  placeholder?: string
  className?: string
  disabled?: boolean
  "aria-label"?: string
}

function toOption(prediction: PlacePrediction): AddressOption {
  return {
    value: prediction.placeId,
    label: prediction.description,
    prediction,
  }
}

/** Door / city picker backed by Google Places via geodata-svc. */
export function AddressCombobox({
  value,
  onValueChange,
  placeholder = "Enter address, city, or zipcode",
  className,
  disabled = false,
  "aria-label": ariaLabel,
}: AddressComboboxProps) {
  const [query, setQuery] = useState(value)
  const [items, setItems] = useState<AddressOption[]>([])
  const [loading, setLoading] = useState(false)
  const [resolving, setResolving] = useState(false)

  useEffect(() => {
    setQuery(value)
  }, [value])

  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) {
      setItems([])
      return
    }
    let cancelled = false
    const handle = window.setTimeout(() => {
      setLoading(true)
      void autocompletePlaces(q)
        .then((predictions) => {
          if (cancelled) return
          setItems(predictions.map(toOption))
        })
        .catch(() => {
          if (!cancelled) setItems([])
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }, 300)
    return () => {
      cancelled = true
      window.clearTimeout(handle)
    }
  }, [query])

  const selected = useMemo(() => {
    if (!value) return null
    const hit = items.find((item) => item.label === value)
    if (hit) return hit
    return {
      value: value,
      label: value,
      prediction: {
        placeId: "",
        description: value,
        mainText: value,
        secondaryText: "",
      },
    }
  }, [items, value])

  return (
    <div className={className}>
      <Combobox
        items={items}
        value={selected}
        filter={null}
        onValueChange={(next) => {
          if (!next) {
            onValueChange(null, "")
            return
          }
          setResolving(true)
          void getPlaceDetails(next.prediction.placeId)
            .then((details) => {
              onValueChange(
                details,
                details?.formattedAddress ?? next.label
              )
            })
            .catch(() => {
              onValueChange(null, next.label)
            })
            .finally(() => setResolving(false))
        }}
        onInputValueChange={(next) => {
          setQuery(next)
          if (!next) onValueChange(null, "")
        }}
        itemToStringLabel={(item) => item?.label ?? ""}
        itemToStringValue={(item) => item?.label ?? ""}
        isItemEqualToValue={(a, b) => a.value === b.value}
        disabled={disabled || resolving}
      >
        <ComboboxInput
          placeholder={
            resolving ? "Resolving…" : loading ? "Searching…" : placeholder
          }
          showClear={Boolean(value)}
          disabled={disabled || resolving}
          aria-label={ariaLabel}
          className="w-full"
        />
        <ComboboxContent>
          <ComboboxEmpty>
            {loading ? "Searching…" : "No places found."}
          </ComboboxEmpty>
          <ComboboxList>
            {(item: AddressOption) => (
              <ComboboxItem key={item.value} value={item}>
                <span className="flex min-w-0 flex-col">
                  <span className="truncate">{item.prediction.mainText}</span>
                  <span className="truncate text-muted-foreground">
                    {item.prediction.secondaryText || item.label}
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
