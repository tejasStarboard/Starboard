import {
  BoatIcon,
  BuildingsIcon,
  CalendarBlankIcon,
  CurrencyDollarIcon,
  HashIcon,
  PathIcon,
  TagIcon,
} from "@phosphor-icons/react"
import {
  CATALOG_STATUSES,
  type CatalogStatus,
  type FreightRateContractDetails,
} from "@workspace/contract"
import { LANE_MODE_OPTIONS, isFreightLaneMode } from "@workspace/quotes"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { SearchCombobox } from "@/components/browse/search-combobox"
import {
  ContractPropertyGroup,
  ContractPropertyItem,
} from "@/components/editor/contract-property-item"
import {
  useCrmCarrierOptions,
  useCrmVendorOptions,
} from "@/hooks/use-crm-company-options"
import { titleCase } from "@/lib/browse-format"
import { CONTRACT_CURRENCIES } from "@/lib/currencies"

const railInputClassName =
  "h-7 border-transparent bg-transparent px-1 text-right shadow-none focus-visible:border-input focus-visible:bg-background"

const railSelectClassName =
  "h-7 w-full justify-end border-transparent bg-transparent px-1 shadow-none"

export function ContractHeaderFields({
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
  const carriers = useCrmCarrierOptions(details.mode)
  const vendors = useCrmVendorOptions()
  const currencyOptions = CONTRACT_CURRENCIES.map((code) => ({
    value: code,
    label: code,
  }))
  return (
    <div className="flex flex-col gap-4">
      <ContractPropertyGroup title="Identity">
        <ContractPropertyItem
          icon={<TagIcon />}
          label="Name"
          htmlFor="contract-name"
        >
          <Input
            id="contract-name"
            value={name}
            className={railInputClassName}
            onChange={(event) => onName(event.target.value)}
          />
        </ContractPropertyItem>
        <ContractPropertyItem
          icon={<HashIcon />}
          label="Contract number"
          htmlFor="contract-number"
        >
          <Input
            id="contract-number"
            value={details.contractNumber ?? ""}
            className={`${railInputClassName} font-mono`}
            onChange={(event) =>
              onDetails({
                contractNumber: event.target.value.trim() || null,
              })
            }
          />
        </ContractPropertyItem>
      </ContractPropertyGroup>

      <ContractPropertyGroup title="Parties">
        <ContractPropertyItem
          icon={<BoatIcon />}
          label="Carrier"
          htmlFor="carrier-name"
        >
          <SearchCombobox
            value={details.carrierName}
            options={carriers.options}
            onValueChange={(carrierName) => onDetails({ carrierName })}
            placeholder="Search carrier"
            emptyLabel="No matching carrier."
            allowCustom
            aria-label="Carrier"
          />
        </ContractPropertyItem>
        <ContractPropertyItem
          icon={<BuildingsIcon />}
          label="Vendor"
          htmlFor="vendor-name"
        >
          <SearchCombobox
            value={details.vendorName ?? ""}
            options={vendors.options}
            onValueChange={(vendorName) =>
              onDetails({ vendorName: vendorName.trim() || null })
            }
            placeholder="Search vendor"
            emptyLabel="No matching vendor."
            allowCustom
            aria-label="Vendor"
          />
        </ContractPropertyItem>
      </ContractPropertyGroup>

      <ContractPropertyGroup title="Terms">
        <ContractPropertyItem icon={<PathIcon />} label="Mode">
          <Select
            value={details.mode}
            onValueChange={(value) => {
              if (!isFreightLaneMode(String(value))) return
              onDetails({ mode: value as typeof details.mode })
            }}
          >
            <SelectTrigger className={railSelectClassName}>
              <SelectValue>
                {LANE_MODE_OPTIONS.find((item) => item.value === details.mode)
                  ?.label ?? details.mode}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {LANE_MODE_OPTIONS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </ContractPropertyItem>
        <ContractPropertyItem
          icon={<CurrencyDollarIcon />}
          label="Currency"
          htmlFor="currency"
        >
          <SearchCombobox
            value={details.currency}
            options={currencyOptions}
            onValueChange={(currency) =>
              onDetails({ currency: currency.trim() || "USD" })
            }
            placeholder="Search currency"
            emptyLabel="No matching currency."
            allowCustom
            aria-label="Currency"
          />
        </ContractPropertyItem>
        <ContractPropertyItem icon={<TagIcon />} label="Status">
          <Select
            value={status}
            onValueChange={(value) => {
              if (
                value === "draft" ||
                value === "active" ||
                value === "expired"
              ) {
                onStatus(value)
              }
            }}
          >
            <SelectTrigger className={railSelectClassName}>
              <SelectValue>{titleCase(status)}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {CATALOG_STATUSES.map((item) => (
                <SelectItem key={item} value={item}>
                  {titleCase(item)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </ContractPropertyItem>
      </ContractPropertyGroup>

      <ContractPropertyGroup title="Validity">
        <ContractPropertyItem
          icon={<CalendarBlankIcon />}
          label="Valid from"
          htmlFor="valid-from"
        >
          <Input
            id="valid-from"
            type="date"
            value={validFrom}
            className={railInputClassName}
            onChange={(event) => onValidFrom(event.target.value)}
          />
        </ContractPropertyItem>
        <ContractPropertyItem
          icon={<CalendarBlankIcon />}
          label="Valid to"
          htmlFor="valid-to"
        >
          <Input
            id="valid-to"
            type="date"
            value={validTo}
            className={railInputClassName}
            onChange={(event) => onValidTo(event.target.value)}
          />
        </ContractPropertyItem>
      </ContractPropertyGroup>
    </div>
  )
}
