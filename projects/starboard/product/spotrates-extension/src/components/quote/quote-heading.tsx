import { useLocationByCode } from "@/geodata/use-location-search"
import { containerTypeLabel } from "@/quote/containers"
import type { QuoteFormValues } from "@/quote/quote-form-schema"

/** The route and equipment of a filled quote, each cut short if too long. */
export function QuoteHeading({ values }: { values: QuoteFormValues }) {
  const origin = usePortName(values.origin)
  const destination = usePortName(values.destination)
  const route = `${origin} → ${destination}`

  return (
    <>
      <span className="block truncate font-medium" title={route}>
        {route}
      </span>
      <span className="block truncate text-xs text-muted-foreground">
        {values.containers.map((container) => (
          <span key={container.containerType} className="mr-3">
            {container.qty}×{containerTypeLabel(container.containerType)}
          </span>
        ))}
      </span>
    </>
  )
}

/** The port's name, or its code until the name arrives. */
function usePortName(code: string) {
  const { data } = useLocationByCode(code)
  return data?.code === code ? data.displayName || data.name : code
}
