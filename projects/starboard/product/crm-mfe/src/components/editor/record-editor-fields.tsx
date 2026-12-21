import {
  isFreightCapabilityService,
  readFreightAccountDetails,
  readFreightRateRequestDetails,
} from "@workspace/crm"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Textarea } from "@workspace/ui/components/textarea"

import { CompanyCapabilityEditor } from "@/components/editor/company-capability-editor"
import { LocationCombobox } from "@/components/shared/location-combobox"
import { OptionCombobox } from "@/components/shared/option-combobox"
import { useRecordOptions } from "@/hooks/use-record-options"
import { useVendorOptions } from "@/hooks/use-vendor-options"
import { CONTRACT_CURRENCIES } from "@/lib/currencies"
import type { CrmBrowseKind } from "@/lib/object-config"

function Field({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  const id = `crm-field-${label.toLowerCase().replace(/\s+/g, "-")}`
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}

export function RecordEditorFields({
  kind,
  draft,
  details,
  buyAmount,
  quoteId,
  receiving,
  applying,
  onBuyAmount,
  onQuoteId,
  onPatch,
  onPatchDetails,
  onReceive,
  onApply,
}: {
  kind: CrmBrowseKind
  draft: Record<string, unknown>
  details: Record<string, unknown>
  buyAmount: string
  quoteId: string
  receiving: boolean
  applying: boolean
  onBuyAmount: (value: string) => void
  onQuoteId: (value: string) => void
  onPatch: (key: string, value: unknown) => void
  onPatchDetails: (key: string, value: unknown) => void
  onReceive: () => void
  onApply: () => void
}) {
  const account = readFreightAccountDetails(details)
  const rateDetails =
    kind === "rate_request" ? readFreightRateRequestDetails(details) : null
  const accounts = useRecordOptions(
    "account",
    kind === "contact" || kind === "opportunity" || kind === "case"
  )
  const vendors = useVendorOptions({
    enabled: kind === "rate_request",
    service: rateDetails?.service,
    mode: rateDetails?.mode,
    origin: rateDetails?.origin,
    destination: rateDetails?.destination,
    selectedId: typeof draft.accountId === "string" ? draft.accountId : null,
  })

  if (kind === "account") {
    return (
      <CompanyCapabilityEditor
        roles={account.roles}
        capabilities={account.capabilities}
        onChange={(capabilities) =>
          onPatchDetails("capabilities", capabilities)
        }
      />
    )
  }

  if (kind === "campaign") return null

  return (
    <div className="flex max-w-2xl flex-col gap-4">
      {kind === "contact" || kind === "lead" ? (
        <>
          <Field
            label="Email"
            value={typeof draft.email === "string" ? draft.email : ""}
            onChange={(value) => onPatch("email", value)}
          />
          <Field
            label="Phone"
            value={typeof draft.phone === "string" ? draft.phone : ""}
            onChange={(value) => onPatch("phone", value)}
          />
        </>
      ) : null}

      {kind === "lead" ? (
        <Field
          label="Company"
          value={typeof draft.companyName === "string" ? draft.companyName : ""}
          onChange={(value) => onPatch("companyName", value)}
        />
      ) : null}

      {kind === "contact" || kind === "opportunity" || kind === "case" ? (
        <div className="flex flex-col gap-1.5">
          <Label>Account</Label>
          <OptionCombobox
            value={typeof draft.accountId === "string" ? draft.accountId : ""}
            options={accounts.data ?? []}
            onValueChange={(value) => onPatch("accountId", value || null)}
            placeholder="Search account"
            emptyLabel="No matching account."
            aria-label="Account"
          />
        </div>
      ) : null}

      {kind === "opportunity" ? (
        <>
          <Field
            label="Amount"
            value={typeof draft.amount === "string" ? draft.amount : ""}
            onChange={(value) => onPatch("amount", value)}
          />
          <div className="flex flex-col gap-1.5">
            <Label>Currency</Label>
            <OptionCombobox
              value={
                typeof draft.currency === "string" ? draft.currency : "USD"
              }
              options={CONTRACT_CURRENCIES.map((code) => ({
                value: code,
                label: code,
              }))}
              onValueChange={(value) => onPatch("currency", value || "USD")}
              placeholder="Search currency"
              emptyLabel="No matching currency."
              allowCustom
              aria-label="Currency"
            />
          </div>
        </>
      ) : null}

      {kind === "activity" ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="crm-activity-body">Body</Label>
          <Textarea
            id="crm-activity-body"
            value={typeof draft.body === "string" ? draft.body : ""}
            onChange={(event) => onPatch("body", event.target.value)}
          />
        </div>
      ) : null}

      {kind === "rate_request" && rateDetails ? (
        <>
          <div className="flex flex-col gap-1.5">
            <Label>Service</Label>
            <OptionCombobox
              value={rateDetails.service}
              options={[
                { value: "carriage", label: "Carriage" },
                { value: "origin", label: "Origin" },
                { value: "destination", label: "Destination" },
              ]}
              onValueChange={(value) =>
                onPatchDetails(
                  "service",
                  isFreightCapabilityService(value) ? value : "carriage"
                )
              }
              placeholder="Service"
              emptyLabel="No matching service."
              aria-label="Service"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Vendor</Label>
            <OptionCombobox
              value={typeof draft.accountId === "string" ? draft.accountId : ""}
              options={vendors.options}
              onValueChange={(value) => onPatch("accountId", value || null)}
              placeholder="Search vendor"
              emptyLabel="No matching vendor."
              aria-label="Vendor"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label>Origin</Label>
              <LocationCombobox
                value={rateDetails.origin ?? ""}
                onValueChange={(value) => onPatchDetails("origin", value)}
                aria-label="Origin"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Destination</Label>
              <LocationCombobox
                value={rateDetails.destination ?? ""}
                onValueChange={(value) => onPatchDetails("destination", value)}
                aria-label="Destination"
              />
            </div>
          </div>
          <div className="flex flex-col gap-2 border p-3">
            <Label htmlFor="crm-buy-amount">Received buy amount</Label>
            <Input
              id="crm-buy-amount"
              value={buyAmount}
              placeholder={rateDetails.buyAmount ?? "0.00"}
              onChange={(event) => onBuyAmount(event.target.value)}
            />
            <Button
              size="sm"
              variant="outline"
              disabled={receiving || !buyAmount.trim()}
              onClick={onReceive}
            >
              Mark received
            </Button>
            <Label htmlFor="crm-apply-quote">Apply to quote id</Label>
            <Input
              id="crm-apply-quote"
              value={
                quoteId ||
                (typeof draft.quoteId === "string" ? draft.quoteId : "")
              }
              onChange={(event) => onQuoteId(event.target.value)}
            />
            <Button size="sm" disabled={applying} onClick={onApply}>
              Apply to quote
            </Button>
          </div>
        </>
      ) : null}
    </div>
  )
}
