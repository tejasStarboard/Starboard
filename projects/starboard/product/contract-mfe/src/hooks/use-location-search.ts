import { useQuery } from "@tanstack/react-query"
import { useDebouncedValue } from "@workspace/shell-kit"

import { searchGeodataLocations } from "@/lib/geodata-api"

export function useLocationSearch(query: string) {
  const debounced = useDebouncedValue(query, 200)
  return useQuery({
    queryKey: ["contract-location-search", debounced],
    queryFn: () => searchGeodataLocations(debounced),
  })
}
