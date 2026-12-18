import {
  CaretDownIcon,
  CaretRightIcon,
  InfoIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
  XIcon,
} from "@phosphor-icons/react";
import {
  formatAmount,
  formatMoney,
  parseNumeric,
  sumChargeLines,
} from "@workspace/quotes";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { ButtonGroup } from "@workspace/ui/components/button-group";
import { Checkbox } from "@workspace/ui/components/checkbox";
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@workspace/ui/components/context-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu";
import { Input } from "@workspace/ui/components/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table";
import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip";
import { cn } from "@workspace/ui/lib/utils";
import { useEffect, useMemo, useState } from "react";

import { AddAirChargeDialog } from "@/components/rates/add-air-charge-dialog";
import {
  AddChargeDialog,
  chargeTypeToCalc,
  type AddChargeDraft,
} from "@/components/rates/add-charge-dialog";
import { AddLclChargeDialog } from "@/components/rates/add-lcl-charge-dialog";
import {
  ManualRateDialog,
  type ManualRateDraft,
} from "@/components/rates/manual-rate-dialog";
import {
  RateSearchSheet,
  type SelectedRateOffer,
} from "@/components/rates/rate-search-sheet";
import type { ChargeLine, RateOffer } from "@/lib/quotes-api";
import type { QuoteListMode } from "@workspace/quotes";

export type ChargeGroup = "ORIGIN" | "DESTINATION" | "GLOBALS";

export type RateOptionKind = "contract" | "spot" | "manual";

export type ChargeLineDraft = {
  key: string;
  id: string | null;
  name: string;
  kind: string;
  currency: string;
  buyAmount: string;
  sellAmount: string;
  quantity: string;
  unit: string;
  calcMethod: string;
  isBaseFreight: boolean;
  includedInTotal: boolean;
  split: boolean;
  containerLabel: string;
  group: ChargeGroup | null;
  source: "rate" | "manual" | "existing";
};

export type RateOption = {
  id: string;
  label: string;
  kind: RateOptionKind;
  carrierName: string | null;
  origin: string | null;
  destination: string | null;
  transitDaysMin: string;
  transitDaysMax: string;
  lines: ChargeLineDraft[];
};

type RateOptionsSectionProps = {
  lines: ChargeLine[];
  currency: string;
  serviceMode?: QuoteListMode | null;
  equipmentTypes?: readonly string[];
  origin?: string | null;
  destination?: string | null;
  carrierName?: string | null;
  disabled?: boolean;
};

const GROUP_ORDER: Array<ChargeGroup | null> = [
  null,
  "ORIGIN",
  "DESTINATION",
  "GLOBALS",
];

function groupForKind(kind: string): ChargeGroup | null {
  switch (kind) {
    case "freight":
      return null;
    case "surcharge":
      return "ORIGIN";
    case "accessorial":
      return "DESTINATION";
    default:
      return "GLOBALS";
  }
}

function toDraft(line: ChargeLine): ChargeLineDraft {
  return {
    key: line.id,
    id: line.id,
    name: line.name,
    kind: line.kind,
    currency: line.currency,
    buyAmount: formatAmount(line.buyAmount),
    sellAmount: formatAmount(line.sellAmount),
    quantity: line.quantity ?? "1",
    unit: line.unit ?? "Per Eq",
    calcMethod: line.calcMethod || "flat",
    isBaseFreight: line.isBaseFreight,
    includedInTotal: line.includedInTotal,
    split: false,
    containerLabel: "—",
    group: groupForKind(line.kind),
    source: "existing",
  };
}

function organizationToGroup(
  organization: AddChargeDraft["organization"],
): ChargeGroup | null {
  switch (organization) {
    case "freight":
      return null;
    case "origin":
      return "ORIGIN";
    case "destination":
      return "DESTINATION";
    case "globals":
      return "GLOBALS";
  }
}

function createLineFromChargeDraft(draft: AddChargeDraft): ChargeLineDraft {
  const calc = chargeTypeToCalc(draft.chargeType);
  return {
    key: crypto.randomUUID(),
    id: null,
    name: draft.name,
    kind: calc.kind,
    currency: draft.currency,
    buyAmount: formatAmount(draft.rate),
    sellAmount: formatAmount(draft.rate),
    quantity: draft.minQty || "1",
    unit: calc.unit,
    calcMethod: calc.calcMethod,
    isBaseFreight: draft.organization === "freight",
    includedInTotal: draft.includedInTotal,
    split: false,
    containerLabel: draft.equipmentType ?? "—",
    group: organizationToGroup(draft.organization),
    source: "manual",
  };
}

function groupToOrganization(
  group: ChargeGroup | null,
  isBaseFreight: boolean,
): AddChargeDraft["organization"] {
  if (isBaseFreight || group == null) return "freight";
  switch (group) {
    case "ORIGIN":
      return "origin";
    case "DESTINATION":
      return "destination";
    case "GLOBALS":
      return "globals";
  }
}

function unitToChargeType(
  unit: string,
  calcMethod: string,
): AddChargeDraft["chargeType"] {
  if (calcMethod === "flat" || unit === "Flat") return "flat";
  switch (unit) {
    case "Per Eq":
      return "per_container";
    case "Per TEU":
      return "per_teu";
    case "Per B/L":
      return "per_bl";
    case "Per Day":
      return "per_day";
    case "Per Hour":
      return "per_hour";
    case "Per Occurrence":
      return "per_occurrence";
    default:
      return "per_container";
  }
}

function draftFromLine(line: ChargeLineDraft): AddChargeDraft {
  return {
    name: line.name,
    organization: groupToOrganization(line.group, line.isBaseFreight),
    chargeType: unitToChargeType(line.unit, line.calcMethod),
    currency: line.currency,
    equipmentType: line.containerLabel === "—" ? null : line.containerLabel,
    rate: formatAmount(line.buyAmount),
    freeQty: "",
    minQty: line.quantity,
    maxQty: "",
    includedInTotal: line.includedInTotal,
  };
}

function applyDraftToLine(
  line: ChargeLineDraft,
  draft: AddChargeDraft,
): ChargeLineDraft {
  const next = createLineFromChargeDraft(draft);
  return {
    ...line,
    name: next.name,
    kind: next.kind,
    currency: next.currency,
    buyAmount: next.buyAmount,
    sellAmount: next.sellAmount,
    quantity: next.quantity,
    unit: next.unit,
    calcMethod: next.calcMethod,
    isBaseFreight: next.isBaseFreight,
    includedInTotal: next.includedInTotal,
    containerLabel: next.containerLabel,
    group: next.group,
  };
}

function createManualOption(input: {
  currency: string;
  origin?: string | null;
  destination?: string | null;
  lines?: ChargeLineDraft[];
  label?: string;
  carrierName?: string | null;
}): RateOption {
  return {
    id: crypto.randomUUID(),
    label: input.label ?? "Manual",
    kind: "manual",
    carrierName: input.carrierName ?? null,
    origin: input.origin ?? null,
    destination: input.destination ?? null,
    transitDaysMin: "",
    transitDaysMax: "",
    lines: input.lines ?? [],
  };
}

function offerLinesToDrafts(
  offer: RateOffer,
  fallbackCurrency: string,
): ChargeLineDraft[] {
  if (offer.chargeLines.length === 0) {
    return [
      {
        key: crypto.randomUUID(),
        id: null,
        name: "Ocean Freight",
        kind: "freight",
        currency: offer.currency || fallbackCurrency,
        buyAmount: formatAmount(offer.buyAmount),
        sellAmount: formatAmount(offer.buyAmount),
        quantity: "1",
        unit: "Per Eq",
        calcMethod: "flat",
        isBaseFreight: true,
        includedInTotal: true,
        split: false,
        containerLabel: "—",
        group: null,
        source: "rate",
      },
    ];
  }

  return offer.chargeLines.map((line, index) => {
    const kind = line.kind ?? (line.isBaseFreight ? "freight" : "surcharge");
    return {
      key: crypto.randomUUID(),
      id: null,
      name: line.name,
      kind,
      currency: line.currency || offer.currency || fallbackCurrency,
      buyAmount: formatAmount(line.buyAmount),
      sellAmount: formatAmount(line.sellAmount ?? line.buyAmount),
      quantity: String(line.quantity ?? 1),
      unit: line.unit ?? "Per Eq",
      calcMethod: "per_unit",
      isBaseFreight: Boolean(line.isBaseFreight) || index === 0,
      includedInTotal: true,
      split: false,
      containerLabel: "—",
      group: groupForKind(kind),
      source: "rate" as const,
    };
  });
}

function createOptionFromOffer(
  offer: SelectedRateOffer,
  currency: string,
  existing: RateOption[],
): RateOption {
  const baseLabel =
    offer.carrierName?.trim() ||
    offer.vendorName?.trim() ||
    (offer.rateKind === "spot" ? "Spot" : "Contract");
  return {
    id: crypto.randomUUID(),
    label: uniqueOptionLabel(baseLabel, existing),
    kind: offer.rateKind,
    carrierName: offer.carrierName,
    origin: offer.origin,
    destination: offer.destination,
    transitDaysMin:
      offer.transitDaysMin != null ? String(offer.transitDaysMin) : "",
    transitDaysMax:
      offer.transitDaysMax != null ? String(offer.transitDaysMax) : "",
    lines: offerLinesToDrafts(offer, currency),
  };
}

function createOptionFromManual(
  draft: ManualRateDraft,
  origin: string | null,
  destination: string | null,
  existing: RateOption[],
): RateOption {
  const label = uniqueOptionLabel(
    draft.carrier.trim() || draft.vendor.trim() || "Manual",
    existing,
  );
  return createManualOption({
    currency: draft.currency,
    origin,
    destination,
    carrierName: draft.carrier.trim() || draft.vendor.trim() || null,
    label,
    lines: [
      {
        key: crypto.randomUUID(),
        id: null,
        name: "Ocean Freight",
        kind: "freight",
        currency: draft.currency,
        buyAmount: formatAmount(draft.buyAmount),
        sellAmount: formatAmount(draft.buyAmount),
        quantity: "1",
        unit: draft.flatRate ? "Flat" : "Per Eq",
        calcMethod: draft.flatRate ? "flat" : "per_unit",
        isBaseFreight: true,
        includedInTotal: true,
        split: false,
        containerLabel: draft.equipmentType || "—",
        group: null,
        source: "manual",
      },
    ],
  });
}

function seedOptions(input: {
  lines: ChargeLine[];
  currency: string;
  origin?: string | null;
  destination?: string | null;
  carrierName?: string | null;
}): RateOption[] {
  const drafts = input.lines.map(toDraft);
  if (drafts.length === 0) {
    return [
      createManualOption({
        currency: input.currency,
        origin: input.origin,
        destination: input.destination,
      }),
    ];
  }

  const carrier = input.carrierName?.trim();
  if (carrier) {
    return [
      {
        id: crypto.randomUUID(),
        label: carrier,
        kind: "contract",
        carrierName: carrier,
        origin: input.origin ?? null,
        destination: input.destination ?? null,
        transitDaysMin: "",
        transitDaysMax: "",
        lines: drafts,
      },
    ];
  }

  return [
    createManualOption({
      currency: input.currency,
      origin: input.origin,
      destination: input.destination,
      lines: drafts,
      label: "Manual",
    }),
  ];
}

function lineQuantity(line: ChargeLineDraft): number {
  return Math.max(parseNumeric(line.quantity), 0);
}

/** Row totals always scale by Qty so the Qty column drives Total Buy / Sell. */
function lineTotalBuy(line: ChargeLineDraft): number {
  if (!line.includedInTotal) return 0;
  return parseNumeric(line.buyAmount) * lineQuantity(line);
}

function lineTotalSell(line: ChargeLineDraft): number {
  if (!line.includedInTotal) return 0;
  return parseNumeric(line.sellAmount) * lineQuantity(line);
}

function lineUnitCost(line: ChargeLineDraft): number {
  return parseNumeric(line.buyAmount);
}

function uniqueOptionLabel(base: string, existing: RateOption[]): string {
  const taken = new Set(existing.map((option) => option.label));
  if (!taken.has(base)) return base;
  let i = 2;
  while (taken.has(`${base} ${i}`)) i += 1;
  return `${base} ${i}`;
}

export function RateOptionsSection({
  lines,
  currency,
  serviceMode = "fcl",
  equipmentTypes = [],
  origin = null,
  destination = null,
  carrierName = null,
  disabled = false,
}: RateOptionsSectionProps) {
  const mode = serviceMode ?? "fcl";
  const [options, setOptions] = useState<RateOption[]>(() =>
    seedOptions({ lines, currency, origin, destination, carrierName }),
  );
  const [activeId, setActiveId] = useState(() => options[0]?.id ?? "");
  const [collapsed, setCollapsed] = useState<Record<ChargeGroup, boolean>>({
    ORIGIN: false,
    DESTINATION: false,
    GLOBALS: false,
  });
  const [markupMode, setMarkupMode] = useState<"amount" | "percent">("amount");
  const [markupInput, setMarkupInput] = useState("");
  const [markupManual, setMarkupManual] = useState(false);
  const [rateSheetOpen, setRateSheetOpen] = useState(false);
  const [manualDialogOpen, setManualDialogOpen] = useState(false);
  const [addChargeOpen, setAddChargeOpen] = useState(false);
  const [editingLineKey, setEditingLineKey] = useState<string | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [seedKey, setSeedKey] = useState(() =>
    lines
      .map((line) => `${line.id}:${line.buyAmount}:${line.sellAmount}`)
      .join("|"),
  );

  useEffect(() => {
    const nextKey = lines
      .map((line) => `${line.id}:${line.buyAmount}:${line.sellAmount}`)
      .join("|");
    if (nextKey === seedKey) return;
    const seeded = seedOptions({
      lines,
      currency,
      origin,
      destination,
      carrierName,
    });
    setOptions(seeded);
    setActiveId(seeded[0]?.id ?? "");
    setSeedKey(nextKey);
    setMarkupManual(false);
    setMarkupInput("");
    setSelectedKeys([]);
  }, [carrierName, currency, destination, lines, origin, seedKey]);

  useEffect(() => {
    setMarkupManual(false);
    setMarkupInput("");
    setSelectedKeys([]);
  }, [activeId]);

  const active = options.find((option) => option.id === activeId) ?? options[0];

  function updateOption(id: string, patch: Partial<RateOption>) {
    setOptions((prev) =>
      prev.map((option) =>
        option.id === id ? { ...option, ...patch } : option,
      ),
    );
  }

  function updateActiveLines(nextLines: ChargeLineDraft[]) {
    if (!active) return;
    updateOption(active.id, { lines: nextLines });
  }

  function patchLine(key: string, patch: Partial<ChargeLineDraft>) {
    if (!active) return;
    updateActiveLines(
      active.lines.map((line) =>
        line.key === key ? { ...line, ...patch } : line,
      ),
    );
  }

  function toggleSelect(key: string, selected: boolean) {
    setSelectedKeys((prev) => {
      if (selected) {
        return prev.includes(key) ? prev : [...prev, key];
      }
      return prev.filter((item) => item !== key);
    });
  }

  function keysForAction(rowKey: string): string[] {
    if (selectedKeys.length > 0) return selectedKeys;
    return [rowKey];
  }

  function patchLines(keys: string[], patch: Partial<ChargeLineDraft>) {
    if (!active || keys.length === 0) return;
    const keySet = new Set(keys);
    updateActiveLines(
      active.lines.map((line) =>
        keySet.has(line.key) ? { ...line, ...patch } : line,
      ),
    );
  }

  function deleteLines(keys: string[]) {
    if (!active || keys.length === 0) return;
    const keySet = new Set(keys);
    updateActiveLines(
      active.lines.filter(
        (line) => !keySet.has(line.key) || line.isBaseFreight,
      ),
    );
    setSelectedKeys((prev) => prev.filter((key) => !keySet.has(key)));
  }

  function addChargeFromDialog(draft: AddChargeDraft) {
    if (!active) return;
    if (editingLineKey) {
      updateActiveLines(
        active.lines.map((line) =>
          line.key === editingLineKey ? applyDraftToLine(line, draft) : line,
        ),
      );
      setEditingLineKey(null);
      return;
    }
    updateActiveLines([...active.lines, createLineFromChargeDraft(draft)]);
  }

  function openAddCharge() {
    setEditingLineKey(null);
    setAddChargeOpen(true);
  }

  function openEditCharge(key: string) {
    if (mode !== "fcl") return;
    setEditingLineKey(key);
    setAddChargeOpen(true);
  }

  const editingLine =
    editingLineKey == null
      ? null
      : (active?.lines.find((line) => line.key === editingLineKey) ?? null);

  function addOffersFromSheet(selected: SelectedRateOffer[]) {
    if (selected.length === 0) return;
    setOptions((prev) => {
      const nextOptions = [...prev];
      let lastId = activeId;
      for (const offer of selected) {
        const next = createOptionFromOffer(offer, currency, nextOptions);
        nextOptions.push(next);
        lastId = next.id;
      }
      setActiveId(lastId);
      return nextOptions;
    });
  }

  function addManualFromDialog(draft: ManualRateDraft) {
    const next = createOptionFromManual(draft, origin, destination, options);
    setOptions((prev) => [...prev, next]);
    setActiveId(next.id);
  }

  function removeOption(id: string) {
    if (options.length <= 1) return;
    const next = options.filter((option) => option.id !== id);
    setOptions(next);
    if (activeId === id) setActiveId(next[0]?.id ?? "");
  }

  const totals = useMemo(() => {
    const drafts = active?.lines ?? [];
    return sumChargeLines(
      drafts.map((line) => ({
        currency: line.currency,
        buyAmount: parseNumeric(line.buyAmount),
        sellAmount: parseNumeric(line.sellAmount),
        quantity: lineQuantity(line),
        // Match row Total Buy / Sell: always scale by Qty.
        calcMethod: "per_unit",
        includedInTotal: line.includedInTotal,
      })),
    );
  }, [active?.lines]);

  const impliedMarkupAmount = totals.sell - totals.buy;
  const impliedMarkupPercent =
    totals.buy > 0 ? (impliedMarkupAmount / totals.buy) * 100 : 0;

  function formatMarkupNumber(value: number): string {
    if (!Number.isFinite(value)) return "0.00";
    return value.toFixed(2);
  }

  const markupDisplay = markupManual
    ? markupInput
    : markupMode === "percent"
      ? formatMarkupNumber(impliedMarkupPercent)
      : formatMarkupNumber(impliedMarkupAmount);

  const markupValue = parseNumeric(markupManual ? markupInput : markupDisplay);
  const markupAmount =
    markupMode === "percent" ? totals.buy * (markupValue / 100) : markupValue;
  const totalSellOverride = markupManual
    ? totals.buy + markupAmount
    : totals.sell;

  const grouped = useMemo(() => {
    const drafts = active?.lines ?? [];
    return GROUP_ORDER.map((group) => ({
      group,
      rows: drafts.filter((line) => line.group === group),
    })).filter((section) => section.rows.length > 0);
  }, [active?.lines]);

  const allLineKeys = useMemo(
    () => (active?.lines ?? []).map((line) => line.key),
    [active?.lines],
  );
  const allSelected =
    allLineKeys.length > 0 &&
    allLineKeys.every((key) => selectedKeys.includes(key));
  const someSelected = selectedKeys.length > 0 && !allSelected;

  function toggleSelectAll(checked: boolean) {
    setSelectedKeys(checked ? allLineKeys : []);
  }

  if (!active) return null;

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-sm font-medium">Rate options</h2>

      <Tabs
        value={active.id}
        onValueChange={(value) => {
          if (value) setActiveId(value);
        }}
        className="gap-3"
      >
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1 overflow-x-auto py-px">
            <TabsList className="!h-auto w-max flex-nowrap justify-start gap-1 bg-transparent p-0">
              {options.map((option) => (
                <TabsTrigger
                  key={option.id}
                  value={option.id}
                  className="!h-8 flex-none shrink-0 gap-1.5 border border-border bg-background px-2.5 text-muted-foreground shadow-none after:hidden data-active:border-foreground/40 data-active:bg-muted data-active:text-foreground data-active:shadow-none"
                >
                  <span className="truncate">{option.label}</span>
                  <Badge
                    variant="secondary"
                    className="text-[10px] font-normal uppercase"
                  >
                    {option.kind}
                  </Badge>
                  {options.length > 1 ? (
                    <span
                      role="button"
                      tabIndex={-1}
                      aria-label={`Remove ${option.label}`}
                      className="rounded-none p-0.5 text-muted-foreground hover:text-foreground"
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        if (disabled) return;
                        removeOption(option.id);
                      }}
                      onKeyDown={(event) => {
                        if (event.key !== "Enter" && event.key !== " ") return;
                        event.preventDefault();
                        event.stopPropagation();
                        if (disabled) return;
                        removeOption(option.id);
                      }}
                    >
                      <XIcon className="size-3" />
                    </span>
                  ) : null}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          <ButtonGroup aria-label="Alternative" className="shrink-0">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={disabled}
              className="h-8 gap-1.5 text-muted-foreground"
              onClick={() => setRateSheetOpen(true)}
            >
              <PlusIcon className="size-3.5" />
              Add Alternative
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={disabled}
                    className="h-8 px-2 text-muted-foreground"
                    aria-label="More alternative options"
                  />
                }
              >
                <CaretDownIcon className="size-3.5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-44">
                <DropdownMenuItem
                  disabled={disabled}
                  onClick={() => setManualDialogOpen(true)}
                >
                  Add manual rate
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </ButtonGroup>
        </div>

      </Tabs>

      <div className="overflow-hidden border">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead className="w-10 px-2">
                <div className="flex items-center justify-center">
                  <Checkbox
                    checked={allSelected}
                    indeterminate={someSelected}
                    disabled={disabled || allLineKeys.length === 0}
                    aria-label="Select all charge lines"
                    onCheckedChange={(checked) =>
                      toggleSelectAll(checked === true)
                    }
                  />
                </div>
              </TableHead>
              <TableHead className="min-w-48">Description</TableHead>
              <TableHead>Container</TableHead>
              <TableHead>Units</TableHead>
              <TableHead>Unit Cost</TableHead>
              <TableHead className="w-20">Qty</TableHead>
              <TableHead className="text-right">Total Buy</TableHead>
              <TableHead className="text-right">Total Sell</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {grouped.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="py-8 text-center text-muted-foreground"
                >
                  No charge lines on this rate option yet.
                </TableCell>
              </TableRow>
            ) : (
              grouped.map((section) => {
                const isCollapsed =
                  section.group != null && collapsed[section.group];
                return (
                  <ChargeGroupRows
                    key={section.group ?? "ungrouped"}
                    group={section.group}
                    rows={section.rows}
                    allLines={active.lines}
                    collapsed={Boolean(isCollapsed)}
                    disabled={disabled}
                    selectedKeys={selectedKeys}
                    onToggleGroup={() => {
                      if (!section.group) return;
                      setCollapsed((prev) => ({
                        ...prev,
                        [section.group!]: !prev[section.group!],
                      }));
                    }}
                    onToggleSelect={toggleSelect}
                    onPatch={patchLine}
                    keysForAction={keysForAction}
                    onPatchLines={patchLines}
                    onDeleteLines={deleteLines}
                    onEditLine={openEditCharge}
                    editEnabled={mode === "fcl"}
                  />
                );
              })
            )}
          </TableBody>
        </Table>

        <div className="flex justify-center border-t py-2">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={disabled}
            className="gap-1.5 text-muted-foreground"
            onClick={openAddCharge}
          >
            <PlusIcon className="size-3.5" />
            Add Charge
          </Button>
        </div>

        <div className="flex flex-col gap-4 border-t bg-muted/20 px-4 py-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="text-[11px] tracking-wide uppercase">
              Transit time
            </span>
            <Input
              value={active.transitDaysMin}
              disabled={disabled}
              inputMode="numeric"
              placeholder="Min"
              aria-label="Transit days min"
              className="h-8 w-16 bg-background"
              onChange={(event) =>
                updateOption(active.id, {
                  transitDaysMin: event.target.value,
                })
              }
            />
            <span>–</span>
            <Input
              value={active.transitDaysMax}
              disabled={disabled}
              inputMode="numeric"
              placeholder="Max"
              aria-label="Transit days max"
              className="h-8 w-16 bg-background"
              onChange={(event) =>
                updateOption(active.id, {
                  transitDaysMax: event.target.value,
                })
              }
            />
            <span>days</span>
          </div>

          <div className="flex w-full flex-col gap-2 sm:max-w-sm sm:w-full">
            <div className="flex items-center justify-between gap-4">
              <span className="text-[11px] tracking-wide text-muted-foreground uppercase">
                Total Buy
              </span>
              <span className="text-sm font-medium tabular-nums">
                {formatMoney(totals.buy, currency)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-1 text-[11px] tracking-wide text-muted-foreground uppercase">
                Markup
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="ghost"
                        className="text-muted-foreground hover:text-foreground"
                        aria-label="Markup help"
                      />
                    }
                  >
                    <InfoIcon className="size-3.5" weight="fill" />
                  </TooltipTrigger>
                  <TooltipContent side="top">
                    Pick a customer for auto margin
                  </TooltipContent>
                </Tooltip>
              </span>
              <div className="flex items-center gap-1">
                <ButtonGroup aria-label="Markup mode">
                  <Button
                    type="button"
                    size="sm"
                    variant={markupMode === "amount" ? "default" : "outline"}
                    disabled={disabled}
                    aria-pressed={markupMode === "amount"}
                    className="h-8 px-2.5 text-xs"
                    onClick={() => setMarkupMode("amount")}
                  >
                    $
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={markupMode === "percent" ? "default" : "outline"}
                    disabled={disabled}
                    aria-pressed={markupMode === "percent"}
                    className="h-8 px-2.5 text-xs"
                    onClick={() => setMarkupMode("percent")}
                  >
                    %
                  </Button>
                </ButtonGroup>
                <Input
                  value={markupDisplay}
                  disabled={disabled}
                  inputMode="decimal"
                  placeholder="0.00"
                  aria-label="Markup"
                  className="h-8 w-28 bg-background text-right tabular-nums"
                  onChange={(event) => {
                    setMarkupManual(true);
                    setMarkupInput(event.target.value);
                  }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 border-t pt-2">
              <span className="text-[11px] tracking-wide text-muted-foreground uppercase">
                Total Sell
              </span>
              <span
                className="text-base font-semibold tabular-nums"
                aria-label="Total sell"
              >
                {formatMoney(totalSellOverride, currency)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <RateSearchSheet
        open={rateSheetOpen}
        onOpenChange={setRateSheetOpen}
        origin={origin}
        destination={destination}
        onAdd={addOffersFromSheet}
      />

      <ManualRateDialog
        open={manualDialogOpen}
        onOpenChange={setManualDialogOpen}
        defaultCurrency={currency}
        onAdd={addManualFromDialog}
      />

      {mode === "fcl" ? (
        <AddChargeDialog
          open={addChargeOpen}
          onOpenChange={(open) => {
            setAddChargeOpen(open);
            if (!open) setEditingLineKey(null);
          }}
          defaultCurrency={currency}
          equipmentOptions={equipmentTypes}
          initialDraft={editingLine ? draftFromLine(editingLine) : null}
          onAdd={addChargeFromDialog}
        />
      ) : null}
      {mode === "lcl" ? (
        <AddLclChargeDialog
          open={addChargeOpen}
          onOpenChange={(open) => {
            setAddChargeOpen(open);
            if (!open) setEditingLineKey(null);
          }}
        />
      ) : null}
      {mode === "air" ? (
        <AddAirChargeDialog
          open={addChargeOpen}
          onOpenChange={(open) => {
            setAddChargeOpen(open);
            if (!open) setEditingLineKey(null);
          }}
        />
      ) : null}
    </div>
  );
}

function ChargeGroupRows({
  group,
  rows,
  allLines,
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
  group: ChargeGroup | null;
  rows: ChargeLineDraft[];
  allLines: ChargeLineDraft[];
  collapsed: boolean;
  disabled: boolean;
  selectedKeys: string[];
  onToggleGroup: () => void;
  onToggleSelect: (key: string, selected: boolean) => void;
  onPatch: (key: string, patch: Partial<ChargeLineDraft>) => void;
  keysForAction: (rowKey: string) => string[];
  onPatchLines: (keys: string[], patch: Partial<ChargeLineDraft>) => void;
  onDeleteLines: (keys: string[]) => void;
  onEditLine: (key: string) => void;
  editEnabled: boolean;
}) {
  const selectedSet = useMemo(() => new Set(selectedKeys), [selectedKeys]);
  const linesByKey = useMemo(
    () => new Map(allLines.map((row) => [row.key, row])),
    [allLines],
  );

  return (
    <>
      {group ? (
        <TableRow className="bg-muted/20 hover:bg-muted/20">
          <TableCell colSpan={8} className="py-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-auto gap-1.5 px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase hover:text-foreground"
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
            const selected = selectedSet.has(line.key);
            const actionKeys = keysForAction(line.key);
            const targets = actionKeys
              .map((key) => linesByKey.get(key))
              .filter((row): row is ChargeLineDraft => row != null);
            const allIncluded =
              targets.length > 0 &&
              targets.every((row) => row.includedInTotal);
            const allSplit =
              targets.length > 0 && targets.every((row) => row.split);
            const canSplit =
              targets.length > 0 &&
              targets.every((row) => row.includedInTotal);
            const canDelete =
              targets.length > 0 &&
              targets.some((row) => !row.isBaseFreight);
            const canEdit =
              editEnabled && !disabled && selectedKeys.length <= 1;

            return (
              <ContextMenu key={line.key}>
                <ContextMenuTrigger
                  render={
                    <TableRow
                      className={cn(
                        "group/row",
                        selected && "bg-muted/40",
                      )}
                      data-selected={selected || undefined}
                    />
                  }
                >
                  <TableCell className="w-10 px-2">
                    <div
                      className={cn(
                        "flex items-center justify-center opacity-0 transition-opacity group-hover/row:opacity-100 group-focus-within/row:opacity-100",
                        selected && "opacity-100",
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
                  <TableCell>
                    <div className="flex min-w-0 items-center gap-2">
                      {line.source === "rate" && group ? (
                        <Badge
                          variant="outline"
                          className="shrink-0 text-[10px] font-normal"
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
                          className="h-7 border-transparent bg-transparent px-1 shadow-none focus-visible:border-input focus-visible:bg-background"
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
                  <TableCell className="tabular-nums">
                    {disabled ? (
                      formatMoney(lineUnitCost(line), line.currency)
                    ) : (
                      <Input
                        value={line.buyAmount}
                        inputMode="decimal"
                        aria-label="Unit cost"
                        className="ml-auto h-7 w-24 border-transparent bg-transparent px-1 shadow-none focus-visible:border-input focus-visible:bg-background"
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
                      inputMode="decimal"
                      aria-label="Quantity"
                      className="ml-auto h-7 w-16 tabular-nums"
                      onChange={(event) =>
                        onPatch(line.key, { quantity: event.target.value })
                      }
                    />
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">
                    {formatMoney(lineTotalBuy(line), line.currency)}
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {formatMoney(lineTotalSell(line), line.currency)}
                  </TableCell>
                </ContextMenuTrigger>
                <ContextMenuContent className="min-w-40">
                  <ContextMenuItem
                    disabled={!canEdit}
                    onClick={() => {
                      if (!canEdit) return;
                      onEditLine(line.key);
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
                      const included = checked === true;
                      onPatchLines(actionKeys, {
                        includedInTotal: included,
                        ...(included ? {} : { split: false }),
                      });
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
            );
          })}
    </>
  );
}
