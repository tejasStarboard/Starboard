import { useMemo, useState } from "react"

import type { GeodataLocationHit } from "@/geodata/api"
import {
  useLocationByCode,
  useLocationSearch,
} from "@/geodata/use-location-search"

export type LocationOption = {
  value: string
  label: string
  code: string
  name: string
}

export function useLocationCombobox(code: string) {
  const [query, setQuery] = useState("")
  const search = useLocationSearch(query)
  const items = useMemo(
    () => (search.data ?? []).map(toLocationOption),
    [search.data]
  )
  // The chosen port is held on to, so that searching for another one does not
  // overwrite what is being typed.
  const [kept, setKept] = useState<LocationOption | null>(null)
  const known = kept?.value === code ? kept : null
  const hit = items.find((item) => item.value === code)
  const resolved = useLocationByCode(known || hit ? "" : code)
  const found =
    known ??
    hit ??
    (resolved.data?.code === code ? toLocationOption(resolved.data) : null)
  if (found && found !== known) setKept(found)
  const unnamed = useMemo(
    () => (code ? { value: code, label: code, code, name: code } : null),
    [code]
  )
  const selected = found ?? unnamed

  return {
    items,
    selected,
    loading: search.isFetching,
    setQuery,
  }
}

function toLocationOption(location: GeodataLocationHit): LocationOption {
  const name = location.displayName || location.name
  return {
    value: location.code,
    label: name,
    code: location.code,
    name,
  }
}
