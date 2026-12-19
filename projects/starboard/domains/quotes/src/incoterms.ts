export const INCOTERMS = [
  "EXW",
  "FCA",
  "CPT",
  "CIP",
  "DAP",
  "DPU",
  "DDP",
  "FAS",
  "FOB",
  "CFR",
  "CIF",
] as const

export type Incoterm = (typeof INCOTERMS)[number]

/** ICC Incoterms® 2020 expanded names. */
export const INCOTERM_NAMES: Record<Incoterm, string> = {
  EXW: "Ex Works",
  FCA: "Free Carrier",
  CPT: "Carriage Paid To",
  CIP: "Carriage and Insurance Paid To",
  DAP: "Delivered at Place",
  DPU: "Delivered at Place Unloaded",
  DDP: "Delivered Duty Paid",
  FAS: "Free Alongside Ship",
  FOB: "Free On Board",
  CFR: "Cost and Freight",
  CIF: "Cost, Insurance and Freight",
}

export const INCOTERM_OPTIONS = INCOTERMS.map((code) => ({
  value: code,
  label: `${code} - ${INCOTERM_NAMES[code]}`,
}))

export function formatIncoterm(code: Incoterm): string {
  return `${code} - ${INCOTERM_NAMES[code]}`
}

export function isIncoterm(value: string): value is Incoterm {
  return (INCOTERMS as readonly string[]).includes(value)
}
