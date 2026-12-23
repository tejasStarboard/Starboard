export const FREIGHT_MODES = ["fcl", "lcl", "air"] as const

export type FreightMode = (typeof FREIGHT_MODES)[number]

export const FREIGHT_MODE_LABELS: Record<FreightMode, string> = {
  fcl: "FCL",
  lcl: "LCL",
  air: "Air",
}

export function isFreightMode(value: unknown): value is FreightMode {
  return FREIGHT_MODES.some((mode) => mode === value)
}
