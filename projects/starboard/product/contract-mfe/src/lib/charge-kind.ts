const CHARGE_KIND_LABELS: Record<string, string> = {
  freight: "Freight",
  surcharge: "Surcharge",
  accessorial: "Accessorial",
  fee: "Fee",
  tax: "Tax",
  other: "Other",
}

export function chargeKindLabel(kind: string) {
  return CHARGE_KIND_LABELS[kind] ?? kind
}
