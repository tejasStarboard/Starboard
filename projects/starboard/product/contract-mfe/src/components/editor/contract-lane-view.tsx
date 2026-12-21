import {
  chargeAppliesToEquipment,
  chargeEquipmentTypes,
  freightCurrency,
  type FreightContractCharge,
  type FreightContractRate,
} from "@workspace/contract"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

export function ContractLaneView({
  rate,
  currency,
  muted,
}: {
  rate: FreightContractRate
  currency: string
  muted: boolean
}) {
  const columns = equipmentColumns(rate)
  const freightRows = freightChargeRows(rate, columns, currency)
  const surchargeRows = pivotCharges(
    rate.charges.filter((charge) => charge.kind !== "freight"),
    columns,
    currency
  )

  return (
    <section
      className={
        muted
          ? "flex flex-col gap-5 text-muted-foreground"
          : "flex flex-col gap-5"
      }
    >
      <RateSheetTable
        title="Freight Charges"
        nameHeader="Freight Charges"
        empty="No freight charges on this lane."
        columns={columns}
        rows={freightRows}
      />
      <RateSheetTable
        title="Surcharges"
        nameHeader="Surcharges"
        empty="No surcharges on this lane."
        columns={columns}
        rows={surchargeRows}
      />
    </section>
  )
}

function RateSheetTable({
  title,
  nameHeader,
  empty,
  columns,
  rows,
}: {
  title: string
  nameHeader: string
  empty: string
  columns: string[]
  rows: RateSheetRow[]
}) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-heading text-xs">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-xs text-muted-foreground">{empty}</p>
      ) : (
        <div className="border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/60 hover:bg-muted/60">
                <TableHead className="h-8 px-3 text-xs font-medium">
                  {nameHeader}
                </TableHead>
                <TableHead className="h-8 px-3 text-xs font-medium">
                  Curr.
                </TableHead>
                {rateColumns(columns).map((column) => (
                  <TableHead
                    key={column}
                    className="h-8 px-3 text-right font-mono text-xs font-medium"
                  >
                    {column}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id} className="hover:bg-transparent">
                  <TableCell className="px-3 py-2 whitespace-normal">
                    {row.name}
                  </TableCell>
                  <TableCell className="px-3 py-2 font-mono">
                    {row.currency}
                  </TableCell>
                  {row.amounts.map((amount, index) => (
                    <TableCell
                      key={`${row.id}-${rateColumns(columns)[index]}`}
                      className="px-3 py-2 text-right tabular-nums"
                    >
                      {amount}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

type RateSheetRow = {
  id: string
  name: string
  currency: string
  amounts: string[]
}

function equipmentColumns(rate: FreightContractRate) {
  const types: string[] = []
  for (const row of rate.equipment) {
    pushType(types, row.equipmentType)
  }
  for (const charge of rate.charges) {
    for (const type of chargeEquipmentTypes(charge.equipmentType)) {
      pushType(types, type)
    }
  }
  return types
}

function pushType(types: string[], value: string | null | undefined) {
  const type = value?.trim()
  if (!type) return
  if (types.some((item) => item.toLowerCase() === type.toLowerCase())) return
  types.push(type)
}

function rateColumns(columns: string[]) {
  return columns.length > 0 ? columns : ["Amount"]
}

function freightChargeRows(
  rate: FreightContractRate,
  columns: string[],
  fallback: string
): RateSheetRow[] {
  const rows: RateSheetRow[] = []
  if (rate.equipment.length > 0) {
    rows.push({
      id: "freight",
      name: "Freight",
      currency: sharedCurrency(
        rate.equipment.map((row) => freightCurrency(row.currency, fallback)),
        fallback
      ),
      amounts: rateColumns(columns).map((column) =>
        column === "Amount"
          ? formatAmount(rate.equipment[0]?.buyAmount ?? "")
          : formatAmount(
              rate.equipment.find(
                (row) =>
                  row.equipmentType.trim().toLowerCase() ===
                  column.toLowerCase()
              )?.buyAmount ?? ""
            )
      ),
    })
  }
  rows.push(
    ...pivotCharges(
      rate.charges.filter((charge) => charge.kind === "freight"),
      columns,
      fallback
    )
  )
  return rows
}

function pivotCharges(
  charges: FreightContractCharge[],
  columns: string[],
  fallback: string
): RateSheetRow[] {
  const groups = new Map<string, FreightContractCharge[]>()
  for (const charge of charges) {
    const name = charge.name.trim() || "Charge"
    const current = groups.get(name) ?? []
    current.push(charge)
    groups.set(name, current)
  }

  return [...groups.entries()].map(([name, items]) => ({
    id: name,
    name,
    currency: sharedCurrency(
      items.map((charge) => freightCurrency(charge.currency, fallback)),
      fallback
    ),
    amounts: rateColumns(columns).map((column) =>
      formatAmount(amountForColumn(items, column))
    ),
  }))
}

function amountForColumn(charges: FreightContractCharge[], column: string) {
  if (column === "Amount") return charges[0]?.buyAmount ?? ""
  const specific = charges.find(
    (charge) =>
      chargeEquipmentTypes(charge.equipmentType).length > 0 &&
      chargeAppliesToEquipment(charge, column)
  )
  if (specific) return specific.buyAmount
  const shared = charges.find(
    (charge) => chargeEquipmentTypes(charge.equipmentType).length === 0
  )
  return shared?.buyAmount ?? ""
}

function sharedCurrency(values: string[], fallback: string) {
  const unique = [
    ...new Set(values.map((value) => value.trim()).filter(Boolean)),
  ]
  if (unique.length === 1) return unique[0] ?? freightCurrency("", fallback)
  if (unique.length > 1) return unique.join(" / ")
  return freightCurrency("", fallback)
}

function formatAmount(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return "—"
  const amount = Number(trimmed)
  return Number.isFinite(amount) ? amount.toFixed(2) : trimmed
}
