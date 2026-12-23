import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@workspace/ui/components/combobox"
import { useEffect, useMemo, useState } from "react"

import { quietComboboxShell } from "@/components/lanes/quiet-combobox"
import {
  usePlaceAutocomplete,
  usePlaceDetails,
} from "@/hooks/use-place-autocomplete"
import type { PlaceAddress, PlacePrediction } from "@/lib/geodata-api"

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
  quiet?: boolean
  align?: "start" | "center" | "end"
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
  quiet = false,
  align = "start",
  "aria-label": ariaLabel,
}: AddressComboboxProps) {
  const [query, setQuery] = useState(value)
  const search = usePlaceAutocomplete(query)
  const details = usePlaceDetails()
  const items = (search.data ?? []).map(toOption)
  const loading = search.isFetching
  const resolving = details.isPending

  useEffect(() => {
    setQuery(value)
  }, [value])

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
    <div {...quietComboboxShell(quiet, className)}>
      <Combobox
        items={items}
        value={selected}
        filter={null}
        onValueChange={(next) => {
          if (!next) {
            onValueChange(null, "")
            return
          }
          void details
            .mutateAsync(next.prediction.placeId)
            .then((resolved) => {
              onValueChange(resolved, resolved?.formattedAddress ?? next.label)
            })
            .catch(() => {
              onValueChange(null, next.label)
            })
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
          showTrigger={!quiet}
          showClear={!quiet && Boolean(value)}
          disabled={disabled || resolving}
          aria-label={ariaLabel}
          className="w-full"
        />
        <ComboboxContent align={align}>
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
