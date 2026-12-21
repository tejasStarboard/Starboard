import type {
  CatalogStatus,
  FreightRateContractDetails,
} from "@workspace/contract"
import { cn } from "@workspace/ui/lib/utils"

import { ContractHeaderFields } from "@/components/editor/contract-header-fields"

export function ContractPropertiesPanel({
  className,
  variant = "rail",
  muted = false,
  name,
  status,
  validFrom,
  validTo,
  details,
  onName,
  onStatus,
  onValidFrom,
  onValidTo,
  onDetails,
}: {
  className?: string
  variant?: "rail" | "sheet"
  muted?: boolean
  name: string
  status: CatalogStatus
  validFrom: string
  validTo: string
  details: FreightRateContractDetails
  onName: (value: string) => void
  onStatus: (value: CatalogStatus) => void
  onValidFrom: (value: string) => void
  onValidTo: (value: string) => void
  onDetails: (patch: Partial<FreightRateContractDetails>) => void
}) {
  return (
    <aside
      className={cn(
        "flex h-full min-h-0 w-full flex-col overflow-hidden bg-card/30",
        variant === "rail" && "border-t lg:border-t-0 lg:border-l",
        muted &&
          "text-muted-foreground [&_[data-slot=select-trigger]]:text-muted-foreground [&_input]:text-muted-foreground [&_p]:text-muted-foreground",
        className
      )}
    >
      {variant === "rail" ? (
        <div className="flex h-7 shrink-0 items-center border-b bg-muted/40 px-2">
          <h2 className="truncate text-xs font-semibold tracking-wide text-foreground uppercase">
            Properties
          </h2>
        </div>
      ) : null}
      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
        <ContractHeaderFields
          name={name}
          status={status}
          validFrom={validFrom}
          validTo={validTo}
          details={details}
          onName={onName}
          onStatus={onStatus}
          onValidFrom={onValidFrom}
          onValidTo={onValidTo}
          onDetails={onDetails}
        />
      </div>
    </aside>
  )
}
