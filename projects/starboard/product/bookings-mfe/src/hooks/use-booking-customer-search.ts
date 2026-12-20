import { useQuery } from "@tanstack/react-query"
import { useDebouncedValue } from "@workspace/shell-kit"

import { searchBookingCustomers } from "@/lib/bookings-api"

export function useBookingCustomerSearch(query: string) {
  const debounced = useDebouncedValue(query.trim(), 200)
  const searching = debounced.length > 0
  return useQuery({
    queryKey: ["bookings", "customers", debounced],
    queryFn: () => searchBookingCustomers(debounced, searching ? 20 : 5),
  })
}
