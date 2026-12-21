import { useQuery } from "@tanstack/react-query"
import { FREIGHT_CAPABILITY_SERVICES } from "@workspace/crm"

import { QuoteRateBuySection } from "@/components/rates/quote-rate-buy-section"
import { useVendorOptions } from "@/hooks/use-crm-company-options"
import {
  listQuoteRateRequests,
  type AppliedRateOption,
} from "@/lib/crm-accounts-api"
import { quoteKeys } from "@/lib/quote-query-keys"

export function QuoteRateSourcing({
  quoteId,
  origin,
  destination,
  mode,
  disabled,
  onApply,
}: {
  quoteId: string
  origin: string | null
  destination: string | null
  mode?: string | null
  disabled?: boolean
  onApply: (option: AppliedRateOption) => void
}) {
  const requests = useQuery({
    queryKey: quoteKeys.rateRequests(quoteId),
    queryFn: () => listQuoteRateRequests(quoteId),
  })
  const carriage = useVendorOptions({
    service: "carriage",
    mode,
    origin,
    destination,
  })
  const originVendors = useVendorOptions({
    service: "origin",
    mode,
    origin,
    destination,
  })
  const destinationVendors = useVendorOptions({
    service: "destination",
    mode,
    origin,
    destination,
  })
  const vendorsByService = {
    carriage: carriage.options,
    origin: originVendors.options,
    destination: destinationVendors.options,
  }

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h3 className="text-sm font-medium">Lane procurement</h3>
        <p className="text-sm text-muted-foreground">
          Buy carriage, origin, and destination from vendors that can serve this
          lane. Margin stays on the quote.
        </p>
      </div>
      {FREIGHT_CAPABILITY_SERVICES.map((service) => (
        <QuoteRateBuySection
          key={service}
          quoteId={quoteId}
          service={service}
          origin={origin}
          destination={destination}
          mode={mode ?? null}
          vendors={vendorsByService[service]}
          requests={requests.data ?? []}
          disabled={disabled}
          onApply={onApply}
        />
      ))}
    </div>
  )
}
