import {
  readFreightAccountDetails,
  readFreightRateRequestDetails,
} from "@workspace/crm"

import type { CrmBrowseKind } from "./object-config"

function text(value: unknown) {
  return typeof value === "string" && value.trim() ? value : ""
}

export function recordSubtitle(
  kind: CrmBrowseKind,
  record: Record<string, unknown>
) {
  switch (kind) {
    case "account": {
      const details = readFreightAccountDetails(record.details)
      return details.roles.join(", ") || "Account"
    }
    case "contact":
      return (
        [text(record.email), text(record.phone)].filter(Boolean).join(" · ") ||
        "Contact"
      )
    case "lead":
      return text(record.companyName) || text(record.email) || "Lead"
    case "opportunity":
      return [text(record.stage), text(record.amount), text(record.currency)]
        .filter(Boolean)
        .join(" · ")
    case "activity":
      return [text(record.kind), text(record.parentKind)]
        .filter(Boolean)
        .join(" · ")
    case "case":
      return text(record.status) || "Case"
    case "campaign":
      return text(record.status) || "Campaign"
    case "rate_request": {
      const details = readFreightRateRequestDetails(record.details)
      return (
        [
          details.service,
          details.origin,
          details.destination,
          details.vendorNameSnapshot,
        ]
          .filter(Boolean)
          .join(" · ") || "Rate request"
      )
    }
  }
}
