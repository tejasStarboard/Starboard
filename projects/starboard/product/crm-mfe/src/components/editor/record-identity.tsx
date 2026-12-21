import {
  companyIsVendor,
  readFreightAccountDetails,
  VENDOR_SUBTYPE_ROLES,
  type VendorSubtypeRole,
} from "@workspace/crm"
import { Badge } from "@workspace/ui/components/badge"
import { Input } from "@workspace/ui/components/input"

import { statusLabel } from "@/lib/record-display"
import type { CrmBrowseConfig } from "@/lib/object-config"

const SUBTYPE_LABELS: Record<VendorSubtypeRole, string> = {
  carrier: "Carrier",
  origin_agent: "Origin Agent",
  dest_agent: "Destination Agent",
}

export function RecordIdentity({
  config,
  draft,
  onTitle,
}: {
  config: CrmBrowseConfig
  draft: Record<string, unknown>
  onTitle: (value: string) => void
}) {
  const titleField = config.titleField
  const title =
    typeof draft[titleField] === "string" ? String(draft[titleField]) : ""
  const status =
    typeof draft[config.statusField] === "string"
      ? String(draft[config.statusField])
      : ""
  const account =
    config.kind === "account" ? readFreightAccountDetails(draft.details) : null
  const vendor = account ? companyIsVendor(account.roles) : false
  const roles = account
    ? vendor
      ? VENDOR_SUBTYPE_ROLES.filter((role) => account.roles.includes(role)).map(
          (role) => SUBTYPE_LABELS[role]
        )
      : ["Customer"]
    : []

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Input
        id="crm-record-title"
        value={title}
        aria-label={titleField === "subject" ? "Subject" : "Name"}
        placeholder={titleField === "subject" ? "Subject" : "Name"}
        className="h-auto border-0 bg-transparent px-0 font-heading text-sm shadow-none focus-visible:ring-0"
        onChange={(event) => onTitle(event.target.value)}
      />
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        {status ? <Badge variant="outline">{statusLabel(status)}</Badge> : null}
        {draft.isActive === false ? (
          <Badge variant="secondary">Inactive</Badge>
        ) : null}
        {roles.map((role) => (
          <Badge key={role} variant="outline">
            {role}
          </Badge>
        ))}
      </div>
    </div>
  )
}
