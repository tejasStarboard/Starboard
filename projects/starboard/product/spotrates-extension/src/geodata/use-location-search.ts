import { useEffect, useState } from "react"

import {
  getGeodataLocation,
  searchGeodataLocations,
  type GeodataLocationHit,
} from "@/geodata/api"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { toastCaught } from "@/toast"

export function useLocationSearch(query: string) {
  const debounced = useDebouncedValue(query, 200)
  const [data, setData] = useState<GeodataLocationHit[]>([])
  const [isFetching, setIsFetching] = useState(false)

  useEffect(() => {
    let cancelled = false
    setIsFetching(true)
    void searchGeodataLocations(debounced)
      .then((hits) => {
        if (!cancelled) setData(hits)
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          setData([])
          toastCaught(caught, "Could not search ports.")
        }
      })
      .finally(() => {
        if (!cancelled) setIsFetching(false)
      })

    return () => {
      cancelled = true
    }
  }, [debounced])

  return { data, isFetching }
}

export function useLocationByCode(code: string) {
  const [data, setData] = useState<GeodataLocationHit | null>(null)

  useEffect(() => {
    if (!code) {
      setData(null)
      return
    }

    let cancelled = false
    void getGeodataLocation(code)
      .then((location) => {
        if (!cancelled) setData(location)
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          setData(null)
          toastCaught(caught, "Could not search ports.")
        }
      })

    return () => {
      cancelled = true
    }
  }, [code])

  return { data }
}
