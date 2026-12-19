import { INCOTERM_OPTIONS, INCOTERMS } from "@workspace/quotes"

export { INCOTERM_OPTIONS, INCOTERMS }

export const CURRENCIES = [
  "USD",
  "EUR",
  "GBP",
  "CAD",
  "AUD",
  "CNY",
  "INR",
] as const

export const FREQUENCIES = [
  { value: "once", label: "Once" },
  { value: "weekly", label: "Weekly" },
  { value: "biweekly", label: "Biweekly" },
] as const

export const DIRECTIONS = [
  { value: "export", label: "Export" },
  { value: "import", label: "Import" },
] as const
