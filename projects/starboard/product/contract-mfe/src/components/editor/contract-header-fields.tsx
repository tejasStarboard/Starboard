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
import { DateRangePickerInput } from "@workspace/ui/components/date-range-picker-input"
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
            placeholder="Set name"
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
            placeholder="Set number"
            className="font-mono"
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
            placeholder="Set carrier"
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
            placeholder="Set vendor"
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
            <SelectTrigger>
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
            placeholder="Set currency"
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
            <SelectTrigger>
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
        <ContractPropertyItem
          icon={<CalendarBlankIcon />}
          label="Validity"
          htmlFor="contract-validity"
        >
          <DateRangePickerInput
            id="contract-validity"
            startDate={validFrom}
            endDate={validTo}
            variant="ghost"
            opens="left"
            placeholder="Set validity"
            clearable
            onRangeChange={({ startDate, endDate }) => {
              onValidFrom(startDate)
              onValidTo(endDate)
            }}
          />
        </ContractPropertyItem>
      </ContractPropertyGroup>
    </div>
  )
}
