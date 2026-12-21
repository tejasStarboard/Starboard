import {
  emptyFreightRateContractDetails,
  type FreightRateContractDetails,
} from "@workspace/contract"
import { isFreightLaneMode } from "@workspace/quotes"

export type ContractCreateDraft = {
  name: string
  contractNumber: string
  carrierName: string
  mode: FreightRateContractDetails["mode"]
  currency: string
  validFrom: string
  validTo: string
}

function localIsoDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function addCalendarMonths(isoDate: string, months: number): string {
  const [year, month, day] = isoDate.split("-").map(Number)
  const target = new Date(year, month - 1 + months, 1)
  const lastDay = new Date(
    target.getFullYear(),
    target.getMonth() + 1,
    0
  ).getDate()
  target.setDate(Math.min(day, lastDay))
  return localIsoDate(target)
}

export function currentMonthValidity(now = new Date()) {
  const validFrom = localIsoDate(now)
  return {
    validFrom,
    validTo: addCalendarMonths(validFrom, 1),
  }
}

export function emptyContractCreateDraft(): ContractCreateDraft {
  const validity = currentMonthValidity()
  return {
    name: "",
    contractNumber: "",
    carrierName: "",
    mode: "fcl",
    currency: "USD",
    validFrom: validity.validFrom,
    validTo: validity.validTo,
  }
}

export function carrierFitsMode(_carrierName: string, _mode: string) {
  return true
}

export function contractCreatePayload(draft: ContractCreateDraft) {
  const details = emptyFreightRateContractDetails()
  return {
    name: draft.name.trim(),
    status: "draft" as const,
    validFrom: draft.validFrom || null,
    validTo: draft.validTo || null,
    details: {
      ...details,
      contractNumber: draft.contractNumber.trim() || null,
      carrierName: draft.carrierName.trim(),
      mode: isFreightLaneMode(draft.mode) ? draft.mode : "fcl",
      currency: draft.currency.trim() || "USD",
    },
  }
}
