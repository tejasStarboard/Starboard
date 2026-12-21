import {
  catalogStatusLabel,
  type CatalogStatus,
  type FreightRateContractDetails,
} from "@workspace/contract"
import { Badge } from "@workspace/ui/components/badge"
import { Switch } from "@workspace/ui/components/switch"

import { formatValidity, modeLabel } from "@/lib/browse-format"

export function ContractIdentityStrip({
  name,
  status,
  isActive,
  validFrom,
  validTo,
  details,
  onActive,
}: {
  name: string
  status: CatalogStatus
  isActive: boolean
  validFrom: string
  validTo: string
  details: FreightRateContractDetails
  onActive: (value: boolean) => void
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div
        className={
          isActive
            ? "flex min-w-0 flex-col gap-1"
            : "flex min-w-0 flex-col gap-1 text-muted-foreground"
        }
      >
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="font-heading text-sm">
            {name.trim() || "Untitled contract"}
          </h1>
          <span className="text-xs text-muted-foreground">
            {formatValidity(validFrom || null, validTo || null)}
          </span>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {details.contractNumber ? (
            <span className="font-mono text-xs text-muted-foreground">
              {details.contractNumber}
            </span>
          ) : null}
          {status !== "active" ? (
            <Badge variant="outline">{catalogStatusLabel(status)}</Badge>
          ) : null}
          {isActive ? null : <Badge variant="secondary">Inactive</Badge>}
          <Badge variant="outline">{modeLabel(details.mode)}</Badge>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Switch
          id="contract-active-strip"
          checked={isActive}
          onCheckedChange={(checked) => onActive(checked === true)}
          aria-label="Contract is active"
          title={
            isActive ? "Used in search and quotes" : "Kept, hidden from use"
          }
        />
      </div>
    </div>
  )
}
