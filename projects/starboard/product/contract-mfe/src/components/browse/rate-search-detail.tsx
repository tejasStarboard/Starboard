import { XIcon } from "@phosphor-icons/react"
import { Link } from "@tanstack/react-router"
import {
  catalogStatusLabel,
  chargeAppliesToEquipment,
  freightCurrency,
  isCatalogStatus,
  readFreightRateContractDetails,
  type FlattenedRateRow,
} from "@workspace/contract"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import type { ReactNode } from "react"

import { useContractQuery } from "@/hooks/use-contract-editor"
import { formatValidity, modeLabel } from "@/lib/browse-format"
import { chargeKindLabel } from "@/lib/charge-kind"
import { chargeLabel, transitLabel } from "@/lib/contract-rate"

export function RateSearchDetail({
  row,
  onClose,
}: {
  row: FlattenedRateRow
  onClose: () => void
}) {
  const contractQuery = useContractQuery(row.contractId)
  const details = contractQuery.data
    ? readFreightRateContractDetails(contractQuery.data.details)
    : null
  const rate = details?.rates.find((item) => item.id === row.rateId)
  const equipment = rate?.equipment.find(
    (item) =>
      item.equipmentType.toLowerCase() === row.equipmentType.toLowerCase()
  )
  const charges =
    rate?.charges.filter((charge) =>
      chargeAppliesToEquipment(charge, row.equipmentType)
    ) ?? []

  return (
    <section className="flex h-full min-h-0 flex-col overflow-hidden border bg-background">
      <div className="flex items-start justify-between gap-3 border-b px-4 py-3">
        <div className="min-w-0">
          <p className="font-heading text-sm">
            {row.origin || "Origin"} → {row.destination || "Destination"}
          </p>
          <Link
            to="/$contractId"
            params={{ contractId: row.contractId }}
            className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            {row.contractName}
          </Link>
        </div>
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          onClick={onClose}
          aria-label="Close rate details"
        >
          <XIcon className="size-4" />
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-4">
        <dl className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          <DetailField label="Carrier" value={row.carrierName} />
          <DetailField label="Vendor" value={row.vendorName} />
          <DetailField label="Mode" value={modeLabel(row.mode)} />
          <DetailField
            label="Status"
            value={
              <Badge variant="secondary">
                {isCatalogStatus(row.status)
                  ? catalogStatusLabel(row.status)
                  : row.status}
              </Badge>
            }
          />
          <DetailField
            label="Equipment"
            value={<span className="font-mono">{row.equipmentType}</span>}
          />
          <DetailField
            label="Buy"
            value={
              <span className="tabular-nums">
                {row.buyAmount || "—"}{" "}
                {freightCurrency(equipment?.currency, row.currency)}
              </span>
            }
          />
          <DetailField
            label="Basis"
            value={
              equipment
                ? equipment.calcMethod === "flat"
                  ? "Flat"
                  : "Per unit"
                : contractQuery.isLoading
                  ? "Loading…"
                  : "—"
            }
          />
          <DetailField
            label="Transit"
            value={rate ? transitLabel(rate) : transitFromRow(row)}
          />
          <DetailField
            label="Validity"
            value={formatValidity(row.validFrom, row.validTo)}
          />
          <DetailField
            label="Contract number"
            value={details?.contractNumber}
          />
        </dl>
        <div className="mt-3 flex flex-col gap-2">
          <h3 className="font-heading text-xs">Charges</h3>
          {contractQuery.isLoading ? (
            <p className="text-xs text-muted-foreground">Loading charges…</p>
          ) : charges.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              {rate ? chargeLabel(rate, row.equipmentType) : "—"}
            </p>
          ) : (
            <div className="border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/60 hover:bg-muted/60">
                    <TableHead className="h-8 px-3 text-xs font-medium">
                      Charge
                    </TableHead>
                    <TableHead className="h-8 px-3 text-xs font-medium">
                      Kind
                    </TableHead>
                    <TableHead className="h-8 px-3 text-xs font-medium">
                      Curr.
                    </TableHead>
                    <TableHead className="h-8 px-3 text-right text-xs font-medium">
                      Amount
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {charges.map((charge, index) => (
                    <TableRow
                      key={`${charge.name}:${index}`}
                      className="hover:bg-transparent"
                    >
                      <TableCell className="px-3 py-2 whitespace-normal">
                        {charge.name || "Charge"}
                      </TableCell>
                      <TableCell className="px-3 py-2 text-muted-foreground">
                        {chargeKindLabel(charge.kind)}
                      </TableCell>
                      <TableCell className="px-3 py-2">
                        {freightCurrency(charge.currency, row.currency)}
                      </TableCell>
                      <TableCell className="px-3 py-2 text-right tabular-nums">
                        {formatChargeAmount(charge.buyAmount)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

function DetailField({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm">{value || "—"}</dd>
    </div>
  )
}

function formatChargeAmount(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return "—"
  const amount = Number(trimmed)
  return Number.isFinite(amount) ? amount.toFixed(2) : trimmed
}

function transitFromRow(row: FlattenedRateRow) {
  return transitLabel({
    id: row.rateId,
    origin: row.origin,
    destination: row.destination,
    viaPorts: [],
    transitDaysMin: row.transitDaysMin,
    transitDaysMax: row.transitDaysMax,
    isActive: true,
    equipment: [],
    charges: [],
  })
}
