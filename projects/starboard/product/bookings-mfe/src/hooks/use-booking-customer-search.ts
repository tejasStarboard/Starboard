import { useQuery } from "@tanstack/react-query"
import { useDebouncedValue } from "@workspace/shell-kit"

import { bookingKeys } from "@/lib/booking-query-keys"
import { searchBookingCustomers } from "@/lib/bookings-api"

export function useBookingCustomerSearch(query: string) {
  const debounced = useDebouncedValue(query.trim(), 200)
  const searching = debounced.length > 0
  return useQuery({
    queryKey: bookingKeys.customers(debounced),
    queryFn: () => searchBookingCustomers(debounced, searching ? 20 : 5),
  })
}
