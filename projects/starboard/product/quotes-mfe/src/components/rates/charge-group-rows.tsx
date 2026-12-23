import {
  CaretDownIcon,
  CaretRightIcon,
  PencilSimpleIcon,
  TrashIcon,
} from "@phosphor-icons/react"
import type { FxRateTable } from "@workspace/fx/convert"
import { formatAmount, formatQuantity } from "@workspace/quotes"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@workspace/ui/components/context-menu"
import { Input } from "@workspace/ui/components/input"
import { TableCell, TableRow } from "@workspace/ui/components/table"
import { QUIET_CONTROL, quietFieldEvents } from "@workspace/ui/lib/quiet-field"
import { cn } from "@workspace/ui/lib/utils"
import { useMemo } from "react"

import {
  lineTotalBuy,
  lineTotalSell,
  lineUnitCost,
  type ChargeGroup,
  type ChargeLineDraft,
} from "@/components/rates/rate-option-model"
import { quotedMoney } from "@/lib/quote-charge-inputs"

export function ChargeGroupRows({
  group,
  rows,
  allLines,
  fx,
  collapsed,
  disabled,
  selectedKeys,
  onToggleGroup,
  onToggleSelect,
  onPatch,
  keysForAction,
  onPatchLines,
  onDeleteLines,
  onEditLine,
  editEnabled,
}: {
  group: ChargeGroup | null
  rows: ChargeLineDraft[]
  allLines: ChargeLineDraft[]
  /** Totals are shown in this table's base currency. */
  fx: FxRateTable
  collapsed: boolean
  disabled: boolean
  selectedKeys: string[]
  onToggleGroup: () => void
  onToggleSelect: (key: string, selected: boolean) => void
  onPatch: (key: string, patch: Partial<ChargeLineDraft>) => void
  keysForAction: (rowKey: string) => string[]
  onPatchLines: (keys: string[], patch: Partial<ChargeLineDraft>) => void
  onDeleteLines: (keys: string[]) => void
  onEditLine: (key: string) => void
  editEnabled: boolean
}) {
  const selectedSet = useMemo(() => new Set(selectedKeys), [selectedKeys])
  const linesByKey = useMemo(
    () => new Map(allLines.map((row) => [row.key, row])),
    [allLines]
  )

  return (
    <>
      {group ? (
        <TableRow className="bg-muted/20 hover:bg-muted/20">
          <TableCell colSpan={9} className="py-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-auto gap-1.5 px-1.5 py-0.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase hover:text-foreground"
              onClick={onToggleGroup}
            >
              {collapsed ? (
                <CaretRightIcon className="size-3.5" />
              ) : (
                <CaretDownIcon className="size-3.5" />
              )}
              {group}
            </Button>
          </TableCell>
        </TableRow>
      ) : null}

      {collapsed
        ? null
        : rows.map((line) => {
            const selected = selectedSet.has(line.key)
            const actionKeys = keysForAction(line.key)
            const targets = actionKeys
              .map((key) => linesByKey.get(key))
              .filter((row): row is ChargeLineDraft => row != null)
            const allIncluded =
              targets.length > 0 && targets.every((row) => row.includedInTotal)
            const allSplit =
              targets.length > 0 && targets.every((row) => row.split)
            const canSplit =
              targets.length > 0 && targets.every((row) => row.includedInTotal)
            const canDelete = targets.some((row) => !row.isBaseFreight)
            const canEdit = editEnabled && !disabled && selectedKeys.length <= 1

            return (
              <ContextMenu key={line.key}>
                <ContextMenuTrigger
                  render={
                    <TableRow
                      className={cn("group/row", selected && "bg-muted/40")}
                      data-selected={selected || undefined}
                    />
                  }
                >
                  <TableCell className="sticky left-0 z-10 w-10 bg-background px-2">
                    <div
                      className={cn(
                        "flex items-center justify-center opacity-100 transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within/row:opacity-100 [@media(hover:hover)]:group-hover/row:opacity-100",
                        selected && "opacity-100"
                      )}
                    >
                      <Checkbox
                        checked={selected}
                        disabled={disabled}
                        aria-label={`Select ${line.name}`}
                        onClick={(event) => event.stopPropagation()}
                        onCheckedChange={(checked) =>
                          onToggleSelect(line.key, checked === true)
                        }
                      />
                    </div>
                  </TableCell>
                  <TableCell className="sticky left-10 z-10 bg-background">
                    <div className="flex min-w-0 items-center gap-2">
                      {line.source === "rate" && group ? (
                        <Badge
                          variant="outline"
                          className="shrink-0 text-xs font-normal"
                        >
                          GLOBAL
                        </Badge>
                      ) : null}
                      {disabled ? (
                        <span className="truncate text-sm font-medium">
                          {line.name}
                        </span>
                      ) : (
                        <Input
                          value={line.name}
                          aria-label="Charge description"
                          className={cn(QUIET_CONTROL, "px-1")}
                          {...quietFieldEvents}
                          onChange={(event) =>
                            onPatch(line.key, { name: event.target.value })
                          }
                        />
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {line.containerLabel}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {line.unit}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {line.currency}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {disabled ? (
                      formatAmount(lineUnitCost(line))
                    ) : (
                      <Input
                        value={line.buyAmount}
                        inputMode="decimal"
                        aria-label="Unit cost"
                        className={cn(QUIET_CONTROL, "ml-auto w-24 px-1")}
                        {...quietFieldEvents}
                        onChange={(event) =>
                          onPatch(line.key, {
                            buyAmount: event.target.value,
                          })
                        }
                        onBlur={() =>
                          onPatch(line.key, {
                            buyAmount: formatAmount(line.buyAmount),
                          })
                        }
                      />
                    )}
                  </TableCell>
                  <TableCell>
                    <Input
                      value={line.quantity}
                      disabled={disabled}
                      inputMode="numeric"
                      aria-label="Quantity"
                      className={cn(
                        QUIET_CONTROL,
                        "ml-auto w-16 px-1 tabular-nums"
                      )}
                      {...quietFieldEvents}
                      onChange={(event) =>
                        onPatch(line.key, { quantity: event.target.value })
                      }
                      onBlur={(event) =>
                        onPatch(line.key, {
                          quantity: formatQuantity(event.currentTarget.value),
                        })
                      }
                    />
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground tabular-nums">
                    {quotedMoney(lineTotalBuy(line), line.currency, fx)}
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {quotedMoney(lineTotalSell(line), line.currency, fx)}
                  </TableCell>
                </ContextMenuTrigger>
                <ContextMenuContent className="min-w-40">
                  <ContextMenuItem
                    disabled={!canEdit}
                    onClick={() => {
                      if (!canEdit) return
                      onEditLine(line.key)
                    }}
                  >
                    <PencilSimpleIcon className="size-3.5" />
                    Edit
                  </ContextMenuItem>
                  <ContextMenuSeparator />
                  <ContextMenuCheckboxItem
                    checked={allIncluded}
                    disabled={disabled || targets.length === 0}
                    onCheckedChange={(checked) => {
                      const included = checked === true
                      onPatchLines(actionKeys, {
                        includedInTotal: included,
                        ...(included ? {} : { split: false }),
                      })
                    }}
                  >
                    Include
                  </ContextMenuCheckboxItem>
                  <ContextMenuCheckboxItem
                    checked={allSplit}
                    disabled={disabled || !canSplit}
                    onCheckedChange={(checked) =>
                      onPatchLines(actionKeys, { split: checked === true })
                    }
                  >
                    Split
                  </ContextMenuCheckboxItem>
                  <ContextMenuSeparator />
                  <ContextMenuItem
                    variant="destructive"
                    disabled={disabled || !canDelete}
                    onClick={() => onDeleteLines(actionKeys)}
                  >
                    <TrashIcon className="size-3.5" />
                    Delete
                  </ContextMenuItem>
                </ContextMenuContent>
              </ContextMenu>
            )
          })}
    </>
  )
}
