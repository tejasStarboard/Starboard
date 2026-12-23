import { describe, expect, test } from "vite-plus/test"

import type {
  ChargeLineDraft,
  RateOption,
} from "@/components/rates/rate-option-model"
import {
  applyMarkupToLines,
  rateLaneSaveFromSnapshot,
  type RateDraftSnapshot,
} from "@/lib/quote-rate-save"

const fx = { base: "USD", rates: {} }

function line(
  patch: Partial<ChargeLineDraft> & Pick<ChargeLineDraft, "key">
): ChargeLineDraft {
  return {
    id: patch.key,
    name: "Charge",
    kind: "freight",
    currency: "USD",
    buyAmount: "100.00",
    sellAmount: "100.00",
    quantity: "2",
    unit: "Per Eq",
    calcMethod: "per_unit",
    isBaseFreight: true,
    includedInTotal: true,
    split: false,
    containerLabel: "40HC",
    group: null,
    source: "manual",
    ...patch,
  }
}

function snapshot(
  lines: ChargeLineDraft[],
  patch: Partial<RateDraftSnapshot> = {}
): RateDraftSnapshot {
  const option: RateOption = {
    id: "opt-1",
    label: "Manual",
    kind: "manual",
    carrierName: null,
    vendorName: null,
    vendorCompanyId: null,
    origin: null,
    destination: null,
    transitDaysMin: "",
    transitDaysMax: "",
    dedupKey: null,
    lines,
  }
  return {
    options: [option],
    activeId: option.id,
    markupMode: "percent",
    markupInput: "10",
    markupManual: true,
    ...patch,
  }
}

describe("applyMarkupToLines", () => {
  test("leaves sell amounts alone until markup is entered", () => {
    const lines = [line({ key: "a" })]
    expect(
      applyMarkupToLines(lines, snapshot(lines, { markupManual: false }), fx)
    ).toEqual(lines)
  })

  test("scales included sell amounts so the column matches a percent markup", () => {
    const lines = [
      line({
        key: "freight",
        buyAmount: "5510.00",
        sellAmount: "5510.00",
        quantity: "1",
      }),
      line({
        key: "thc",
        kind: "surcharge",
        group: "ORIGIN",
        buyAmount: "127.76",
        sellAmount: "127.76",
        quantity: "1",
        isBaseFreight: false,
      }),
    ]
    const marked = applyMarkupToLines(lines, snapshot(lines), fx)
    expect(marked[0]?.sellAmount).toBe("6061.00")
    expect(marked[1]?.sellAmount).toBe("140.54")
    expect(marked[0]?.buyAmount).toBe("5510.00")
  })

  test("does not mark up a line that is left out of the total", () => {
    const lines = [
      line({ key: "included", quantity: "1" }),
      line({
        key: "excluded",
        quantity: "1",
        includedInTotal: false,
        isBaseFreight: false,
      }),
    ]
    const marked = applyMarkupToLines(lines, snapshot(lines), fx)
    expect(marked[0]?.sellAmount).toBe("110.00")
    expect(marked[1]?.sellAmount).toBe("100.00")
  })
})

describe("rateLaneSaveFromSnapshot", () => {
  test("keeps each line's container and carrier-rate mark", () => {
    const lines = [
      line({
        key: "freight",
        containerLabel: "20GP",
        source: "rate",
        quantity: "1",
      }),
      line({
        key: "thc",
        name: "Terminal Handling Service - Origin",
        kind: "surcharge",
        group: "ORIGIN",
        containerLabel: "40HC",
        source: "rate",
        isBaseFreight: false,
        quantity: "1",
      }),
      line({
        key: "doc",
        name: "Documentation Fee Origin",
        kind: "surcharge",
        group: "ORIGIN",
        containerLabel: "—",
        source: "manual",
        isBaseFreight: false,
        quantity: "1",
      }),
    ]
    const saved = rateLaneSaveFromSnapshot(snapshot(lines), fx)
    expect(saved.legs[0]?.chargeLines).toMatchObject([
      { containerType: "20GP", fromRate: true },
      { containerType: "40HC", fromRate: true },
      { containerType: null, fromRate: false },
    ])
  })

  test("keeps the rate key so the same rate cannot be added twice", () => {
    const lines = [line({ key: "freight", quantity: "1" })]
    const saved = rateLaneSaveFromSnapshot(
      snapshot(lines, {
        options: [
          {
            ...snapshot(lines).options[0]!,
            dedupKey: "rate:contract-1",
          },
        ],
      }),
      fx
    )
    expect(saved.legs[0]?.sourceRateId).toBe("rate:contract-1")
  })
})
