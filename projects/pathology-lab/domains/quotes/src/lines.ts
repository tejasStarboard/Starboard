import { parseNumeric, roundMoney } from "@workspace/quotes-kernel"

import {
  findPathologyPanel,
  findPathologyRateList,
  findPathologySurcharge,
  findPathologyTest,
} from "./catalog"
import type { PathologyLineDetails } from "./details-schema"

export type PathologyChargeLineDraft = {
  code: string
  name: string
  kind: string
  buyAmount: number
  sellAmount: number
  details: PathologyLineDetails
}

export function applyRateListPrice(
  listPrice: number,
  rateListId: string | null | undefined
): number {
  const rateList = findPathologyRateList(rateListId ?? "walk_in")
  const discount = rateList?.discountPct ?? 0
  return roundMoney(listPrice * (1 - discount / 100))
}

export function lineFromTest(
  testId: string,
  rateListId: string | null | undefined
): PathologyChargeLineDraft | null {
  const test = findPathologyTest(testId)
  if (!test) return null
  const sell = applyRateListPrice(test.listPrice, rateListId)
  return {
    code: test.cpt,
    name: test.name,
    kind: test.fulfillment === "send_out" ? "send_out" : "test",
    buyAmount: roundMoney(test.listPrice * 0.6),
    sellAmount: sell,
    details: {
      catalogKind: test.fulfillment === "send_out" ? "send_out" : "test",
      catalogId: test.id,
      department: test.department,
      specimen: test.specimen,
      container: test.container,
      tat: test.tat,
    },
  }
}

export function lineFromPanel(
  panelId: string,
  rateListId: string | null | undefined
): PathologyChargeLineDraft | null {
  const panel = findPathologyPanel(panelId)
  if (!panel) return null
  const sell = applyRateListPrice(panel.packagePrice, rateListId)
  return {
    code: panel.code,
    name: panel.name,
    kind: "panel",
    buyAmount: roundMoney(panel.packagePrice * 0.6),
    sellAmount: sell,
    details: {
      catalogKind: "panel",
      catalogId: panel.id,
      department: null,
      specimen: null,
      container: null,
      tat: null,
      memberTestIds: panel.memberTestIds,
    },
  }
}

export function lineFromSurcharge(
  surchargeId: string
): PathologyChargeLineDraft | null {
  const surcharge = findPathologySurcharge(surchargeId)
  if (!surcharge) return null
  return {
    code: surcharge.code,
    name: surcharge.name,
    kind: "surcharge",
    buyAmount: 0,
    sellAmount: surcharge.listPrice,
    details: {
      catalogKind: "surcharge",
      catalogId: surcharge.id,
      department: null,
      specimen: null,
      container: null,
      tat: null,
    },
  }
}

export function repriceCatalogLine(
  line: PathologyChargeLineDraft,
  rateListId: string | null | undefined
): PathologyChargeLineDraft {
  const catalogId = line.details.catalogId
  if (!catalogId) return line
  if (line.details.catalogKind === "panel") {
    return lineFromPanel(catalogId, rateListId) ?? line
  }
  if (
    line.details.catalogKind === "test" ||
    line.details.catalogKind === "send_out"
  ) {
    return lineFromTest(catalogId, rateListId) ?? line
  }
  return line
}

export function overrideSellAmount(
  line: PathologyChargeLineDraft,
  sellAmount: string | number | null | undefined
): PathologyChargeLineDraft {
  if (sellAmount == null || sellAmount === "") return line
  return { ...line, sellAmount: roundMoney(parseNumeric(sellAmount)) }
}
