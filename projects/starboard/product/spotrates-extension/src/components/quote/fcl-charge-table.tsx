import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

import type {
  FclChargeGroup,
  FclRateOffer,
  FclSpotFee,
} from "@/rates/fcl/types"
import { formatAmount } from "@/rates/format"

const CHARGE_GROUPS: Array<{ id: FclChargeGroup; label: string }> = [
  { id: "freight", label: "Freight" },
  { id: "origin", label: "Origin" },
  { id: "destination", label: "Destination" },
  { id: "other", label: "Other" },
]

export function FclChargeTable({ offer }: { offer: FclRateOffer }) {
  return (
    <Table className="text-xs">
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="h-auto px-1.5 py-1.5">Charge name</TableHead>
          <TableHead className="h-auto px-1.5 py-1.5">Currency</TableHead>
          <TableHead className="h-auto px-1.5 py-1.5">Equipment</TableHead>
          <TableHead className="h-auto px-1.5 py-1.5 text-right">
            Amount
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {CHARGE_GROUPS.map((group) => {
          const lines = offer.charges.lines.filter(
            (line) => line.group === group.id
          )
          if (lines.length === 0) {
            return null
          }
          return (
            <ChargeGroupRows key={group.id} label={group.label} lines={lines} />
          )
        })}
      </TableBody>
      {offer.charges.total !== null ? (
        <TableFooter className="bg-transparent">
          <TableRow className="hover:bg-transparent">
            <TableCell className="px-1.5 py-1.5 whitespace-normal">
              Total
            </TableCell>
            <TableCell className="px-1.5 py-1.5">
              {offer.charges.currency}
            </TableCell>
            <TableCell className="px-1.5 py-1.5">—</TableCell>
            <TableCell className="px-1.5 py-1.5 text-right tabular-nums">
              {formatAmount(offer.charges.total)}
            </TableCell>
          </TableRow>
        </TableFooter>
      ) : null}
    </Table>
  )
}

export function FclSpotFeeTable({ fees }: { fees: FclSpotFee[] }) {
  return (
    <Table className="text-xs">
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="h-auto px-1.5 py-1.5">Charge name</TableHead>
          <TableHead className="h-auto px-1.5 py-1.5">Currency</TableHead>
          <TableHead className="h-auto px-1.5 py-1.5">Equipment</TableHead>
          <TableHead className="h-auto px-1.5 py-1.5 text-right">
            Amount
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {fees.map((fee, index) => (
          <TableRow
            key={`${fee.containerType}-${fee.name}-${index}`}
            className="hover:bg-transparent"
          >
            <TableCell className="px-1.5 py-1.5 whitespace-normal">
              {fee.name}
            </TableCell>
            <TableCell className="px-1.5 py-1.5">{fee.currency}</TableCell>
            <TableCell className="px-1.5 py-1.5">{fee.containerType}</TableCell>
            <TableCell className="px-1.5 py-1.5 text-right tabular-nums">
              {formatAmount(fee.amount)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function ChargeGroupRows({
  label,
  lines,
}: {
  label: string
  lines: FclRateOffer["charges"]["lines"]
}) {
  return (
    <>
      <TableRow className="hover:bg-transparent">
        <TableCell
          colSpan={4}
          className="px-1.5 py-1.5 whitespace-normal text-muted-foreground"
        >
          {label}
        </TableCell>
      </TableRow>
      {lines.map((line, index) => (
        <TableRow
          key={`${line.description}-${line.containerType ?? "doc"}-${index}`}
          className="hover:bg-transparent"
        >
          <TableCell className="px-1.5 py-1.5 whitespace-normal">
            {line.description}
          </TableCell>
          <TableCell className="px-1.5 py-1.5">{line.currency}</TableCell>
          <TableCell className="px-1.5 py-1.5">
            {line.containerType ?? "—"}
          </TableCell>
          <TableCell className="px-1.5 py-1.5 text-right tabular-nums">
            {formatAmount(line.total)}
          </TableCell>
        </TableRow>
      ))}
    </>
  )
}
