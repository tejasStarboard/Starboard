import type { FxRateTable } from "@workspace/fx"
import {
  foreignCurrencies,
  formatQuantity,
  parseNumeric,
  sumChargeLines,
} from "@workspace/quotes"
import { useEffect, useMemo, useRef, useState } from "react"

import type { AddChargeDraft } from "@/components/rates/add-charge-dialog"
import type { ManualRateDraft } from "@/components/rates/manual-rate-dialog"
import {
  applyDraftToLine,
  createLineFromChargeDraft,
  createManualOption,
  createOptionFromManual,
  createOptionFromOffer,
  GROUP_ORDER,
  type ChargeGroup,
  type ChargeLineDraft,
  type RateOption,
} from "@/components/rates/rate-option-model"
import { seedRateOptions } from "@/components/rates/rate-option-seed"
import type { SelectedRateOffer } from "@/components/rates/rate-search-sheet"
import {
  applyMarkupToLines,
  serializeRateDraft,
  type RateDraftSnapshot,
} from "@/lib/quote-rate-save"
import { chargeInputs } from "@/lib/quote-charge-inputs"
import { addedRateKeys, rateDedupKey } from "@/lib/rate-dedup-key"
import type { AppliedRateOption } from "@/lib/crm-accounts-api"
import type { ChargeLine, Leg } from "@/lib/quotes-api"

function seedKeyFor(input: {
  lines: ChargeLine[]
  legs?: Leg[] | null
  transitDaysMin?: number | null
  transitDaysMax?: number | null
}) {
  const legKey = (input.legs ?? [])
    .map(
      (leg) =>
        `${leg.id}:${leg.isRateAlternative ? 1 : 0}:${leg.chargeLines
          .map((line) => `${line.id}:${line.buyAmount}:${line.sellAmount}`)
          .join(",")}`
    )
    .join("|")
  return [
    input.lines
      .map((line) => `${line.id}:${line.buyAmount}:${line.sellAmount}`)
      .join("|"),
    legKey,
    input.transitDaysMin ?? "",
    input.transitDaysMax ?? "",
  ].join(":")
}

export function useRateOptionsState(input: {
  lines: ChargeLine[]
  legs?: Leg[] | null
  currency: string
  origin?: string | null
  destination?: string | null
  carrierName?: string | null
  transitDaysMin?: number | null
  transitDaysMax?: number | null
  initialSnapshot?: RateDraftSnapshot | null
  fx: FxRateTable
}) {
  const {
    lines,
    legs = null,
    currency,
    origin = null,
    destination = null,
    carrierName = null,
    transitDaysMin = null,
    transitDaysMax = null,
    initialSnapshot = null,
    fx,
  } = input

  const seedInput = {
    lines,
    legs,
    currency,
    origin,
    destination,
    carrierName,
    transitDaysMin,
    transitDaysMax,
  }
  const seeded = seedRateOptions(seedInput)
  const seedSnapshot: RateDraftSnapshot = {
    options: seeded,
    activeId: seeded[0]?.id ?? "",
    markupMode: "amount",
    markupInput: "",
    markupManual: false,
  }

  const [options, setOptions] = useState<RateOption[]>(
    () => initialSnapshot?.options ?? seeded
  )
  const [activeId, setActiveId] = useState(
    () => initialSnapshot?.activeId ?? options[0]?.id ?? ""
  )
  const [collapsed, setCollapsed] = useState<Record<ChargeGroup, boolean>>({
    ORIGIN: false,
    DESTINATION: false,
    GLOBALS: false,
  })
  const [markupMode, setMarkupMode] = useState<"amount" | "percent">(
    () => initialSnapshot?.markupMode ?? "amount"
  )
  const [markupInput, setMarkupInput] = useState(
    () => initialSnapshot?.markupInput ?? ""
  )
  const [markupManual, setMarkupManual] = useState(
    () => initialSnapshot?.markupManual ?? false
  )
  const [selectedKeys, setSelectedKeys] = useState<string[]>([])
  const [seedKey, setSeedKey] = useState(() =>
    seedKeyFor({ lines, legs, transitDaysMin, transitDaysMax })
  )
  const baselineRef = useRef(serializeRateDraft(seedSnapshot))

  useEffect(() => {
    const nextKey = seedKeyFor({ lines, legs, transitDaysMin, transitDaysMax })
    if (nextKey === seedKey) return
    const nextSeeded = seedRateOptions({
      lines,
      legs,
      currency,
      origin,
      destination,
      carrierName,
      transitDaysMin,
      transitDaysMax,
    })
    setOptions(nextSeeded)
    setActiveId(nextSeeded[0]?.id ?? "")
    setSeedKey(nextKey)
    setMarkupManual(false)
    setMarkupInput("")
    setSelectedKeys([])
    baselineRef.current = serializeRateDraft({
      options: nextSeeded,
      activeId: nextSeeded[0]?.id ?? "",
      markupMode: "amount",
      markupInput: "",
      markupManual: false,
    })
  }, [
    carrierName,
    currency,
    destination,
    legs,
    lines,
    origin,
    seedKey,
    transitDaysMax,
    transitDaysMin,
  ])

  useEffect(() => {
    setMarkupManual(false)
    setMarkupInput("")
    setSelectedKeys([])
  }, [activeId])

  const active = options.find((option) => option.id === activeId) ?? options[0]

  function updateOption(id: string, patch: Partial<RateOption>) {
    setOptions((prev) =>
      prev.map((option) =>
        option.id === id ? { ...option, ...patch } : option
      )
    )
  }

  function updateActiveLines(nextLines: ChargeLineDraft[]) {
    if (!active) return
    updateOption(active.id, { lines: nextLines })
  }

  function patchLine(key: string, patch: Partial<ChargeLineDraft>) {
    if (!active) return
    updateActiveLines(
      active.lines.map((line) =>
        line.key === key ? { ...line, ...patch } : line
      )
    )
  }

  function toggleSelect(key: string, selected: boolean) {
    setSelectedKeys((prev) => {
      if (selected) return prev.includes(key) ? prev : [...prev, key]
      return prev.filter((item) => item !== key)
    })
  }

  function keysForAction(rowKey: string): string[] {
    if (selectedKeys.length > 0) return selectedKeys
    return [rowKey]
  }

  function patchLines(keys: string[], patch: Partial<ChargeLineDraft>) {
    if (!active || keys.length === 0) return
    const keySet = new Set(keys)
    updateActiveLines(
      active.lines.map((line) =>
        keySet.has(line.key) ? { ...line, ...patch } : line
      )
    )
  }

  function deleteLines(keys: string[]) {
    if (!active || keys.length === 0) return
    const keySet = new Set(keys)
    updateActiveLines(
      active.lines.filter((line) => !keySet.has(line.key) || line.isBaseFreight)
    )
    setSelectedKeys((prev) => prev.filter((key) => !keySet.has(key)))
  }

  function addChargeFromDialog(
    draft: AddChargeDraft,
    editingLineKey: string | null
  ) {
    if (!active) return
    if (editingLineKey) {
      updateActiveLines(
        active.lines.map((line) =>
          line.key === editingLineKey ? applyDraftToLine(line, draft) : line
        )
      )
      return
    }
    updateActiveLines([...active.lines, createLineFromChargeDraft(draft)])
  }

  function addOffersFromSheet(selected: SelectedRateOffer[]) {
    if (selected.length === 0) return
    setOptions((prev) => {
      const nextOptions = [...prev]
      let lastId = activeId
      const taken = addedRateKeys(nextOptions)
      for (const offer of selected) {
        const key = rateDedupKey(offer)
        if (taken.has(key)) continue
        const next = createOptionFromOffer(offer, currency, nextOptions)
        nextOptions.push(next)
        taken.add(key)
        lastId = next.id
      }
      setActiveId(lastId)
      return nextOptions
    })
  }

  function addManualFromDialog(draft: ManualRateDraft) {
    const next = createOptionFromManual(draft, origin, destination, options)
    setOptions((prev) => [...prev, next])
    setActiveId(next.id)
  }

  function addSourcedOption(option: AppliedRateOption) {
    const next = createManualOption({
      currency: option.currency || currency,
      origin: option.origin ?? origin,
      destination: option.destination ?? destination,
      label: option.label,
      carrierName: option.carrierName,
      vendorName: option.vendorNameSnapshot,
      vendorCompanyId: option.vendorCompanyId,
      kind: "sourced",
      lines: option.charges.map((charge) => ({
        key: crypto.randomUUID(),
        id: null,
        name: charge.name,
        kind: charge.kind,
        currency: charge.currency,
        buyAmount: charge.buyAmount,
        sellAmount: charge.buyAmount,
        quantity: formatQuantity(charge.quantity),
        unit: charge.unit ?? "Flat",
        calcMethod: charge.calcMethod,
        isBaseFreight: charge.isBaseFreight,
        includedInTotal: true,
        split: false,
        containerLabel: option.equipment ?? "—",
        group: null,
        source: "manual" as const,
      })),
    })
    setOptions((prev) => [...prev, next])
    setActiveId(next.id)
  }

  function removeOption(id: string) {
    const next = options.filter((option) => option.id !== id)
    setOptions(next)
    if (activeId === id) setActiveId(next[0]?.id ?? "")
  }

  const foreign = foreignCurrencies(chargeInputs(active?.lines ?? []), fx.base)
  // A total with a rate missing would be wrong, so none is calculated.
  const unrated = foreign.some((code) => !fx.rates[code])
  const totals = unrated
    ? { buy: 0, sell: 0 }
    : sumChargeLines(chargeInputs(active?.lines ?? []), fx)

  const impliedMarkupAmount = totals.sell - totals.buy
  const impliedMarkupPercent =
    totals.buy > 0 ? (impliedMarkupAmount / totals.buy) * 100 : 0

  function formatMarkupNumber(value: number): string {
    if (!Number.isFinite(value)) return "0.00"
    return value.toFixed(2)
  }

  const markupDisplay = markupManual
    ? markupInput
    : markupMode === "percent"
      ? formatMarkupNumber(impliedMarkupPercent)
      : formatMarkupNumber(impliedMarkupAmount)

  const markupValue = parseNumeric(markupManual ? markupInput : markupDisplay)
  const markupAmount =
    markupMode === "percent" ? totals.buy * (markupValue / 100) : markupValue
  const totalSellOverride = markupManual
    ? totals.buy + markupAmount
    : totals.sell

  const previewLines = useMemo(
    () =>
      active
        ? applyMarkupToLines(
            active.lines,
            {
              options,
              activeId,
              markupMode,
              markupInput,
              markupManual,
            },
            fx
          )
        : [],
    [active, activeId, fx, markupInput, markupManual, markupMode, options]
  )

  const grouped = useMemo(() => {
    return GROUP_ORDER.map((group) => ({
      group,
      rows: previewLines.filter((line) => line.group === group),
    })).filter((section) => section.rows.length > 0)
  }, [previewLines])

  const allLineKeys = useMemo(
    () => (active?.lines ?? []).map((line) => line.key),
    [active?.lines]
  )
  const allSelected =
    allLineKeys.length > 0 &&
    allLineKeys.every((key) => selectedKeys.includes(key))
  const someSelected = selectedKeys.length > 0 && !allSelected

  function toggleSelectAll(checked: boolean) {
    setSelectedKeys(checked ? allLineKeys : [])
  }

  const snapshot: RateDraftSnapshot = {
    options,
    activeId,
    markupMode,
    markupInput,
    markupManual,
  }
  const isDirty = serializeRateDraft(snapshot) !== baselineRef.current

  return {
    options,
    active,
    snapshot,
    isDirty,
    setActiveId,
    collapsed,
    setCollapsed,
    markupMode,
    setMarkupMode,
    markupDisplay,
    totalSellOverride,
    selectedKeys,
    totals,
    grouped,
    allLineKeys,
    allSelected,
    someSelected,
    foreign,
    unrated,
    updateOption,
    patchLine,
    toggleSelect,
    keysForAction,
    patchLines,
    deleteLines,
    addChargeFromDialog,
    addOffersFromSheet,
    addManualFromDialog,
    addSourcedOption,
    removeOption,
    toggleSelectAll,
    setMarkupManual,
    setMarkupInput,
  }
}
