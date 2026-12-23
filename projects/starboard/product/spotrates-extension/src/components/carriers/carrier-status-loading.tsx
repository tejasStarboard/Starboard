import { Skeleton } from "@workspace/ui/components/skeleton"
import { Spinner } from "@workspace/ui/components/spinner"

import { CARRIERS, type Carrier } from "@/carriers/catalog"

export function CarrierStatusLoading({
  carriers = CARRIERS,
}: {
  carriers?: readonly Carrier[]
}) {
  return (
    <div className="flex flex-col gap-2" aria-busy="true" aria-live="polite">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Spinner />
        Checking logins…
      </div>
      <ul className="overflow-hidden border border-border">
        {carriers.map((carrier) => (
          <li
            key={carrier.id}
            className="flex items-center justify-between gap-3 border-t border-border px-3 py-2.5 first:border-t-0"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-32" />
            </div>
            <Skeleton className="h-7 w-16" />
          </li>
        ))}
      </ul>
    </div>
  )
}
