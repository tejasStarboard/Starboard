/** Stored on lanes/legs — aligned with Starboard qv2 service_type values. */
export const SERVICE_TYPES = [
  "fcl",
  "lcl",
  "air",
  "ftl",
  "ltl",
  "origin_cartage",
  "destination_cartage",
  "origin_drayage",
  "destination_drayage",
  "cartage",
  "rail",
  "other",
] as const

export type ServiceType = (typeof SERVICE_TYPES)[number]

/** Point-to-point trucking modes (door → door, no ports). */
export const P2P_SERVICE_TYPES = ["ftl", "ltl"] as const

export type P2pServiceType = (typeof P2P_SERVICE_TYPES)[number]

export function isP2pServiceType(
  value: string | null | undefined
): value is P2pServiceType {
  return value === "ftl" || value === "ltl"
}

/** Quotes list / filter dropdown — labels match product UI. */
export const QUOTE_LIST_MODES = [
  { value: "fcl", label: "FCL" },
  { value: "lcl", label: "LCL" },
  { value: "air", label: "Air" },
  { value: "ltl", label: "LTL" },
  { value: "ftl", label: "FTL" },
  { value: "origin_cartage", label: "Cartage (Origin)" },
  { value: "destination_cartage", label: "Cartage (Dest)" },
  { value: "origin_drayage", label: "Drayage (Origin)" },
  { value: "destination_drayage", label: "Drayage (Dest)" },
] as const

export type QuoteListMode = (typeof QUOTE_LIST_MODES)[number]["value"]

/** Main freight modes shown on the lane mode selector (Starboard QGS). */
export const LANE_MODE_OPTIONS = [
  { value: "fcl", label: "FCL" },
  { value: "lcl", label: "LCL" },
  { value: "air", label: "Air" },
  { value: "ltl", label: "LTL" },
  { value: "ftl", label: "FTL" },
] as const satisfies ReadonlyArray<{ value: QuoteListMode; label: string }>

export const FREIGHT_LANE_MODES = ["fcl", "lcl", "air", "ftl", "ltl"] as const

export type FreightLaneMode = (typeof FREIGHT_LANE_MODES)[number]

export function isFreightLaneMode(
  value: string | null | undefined
): value is FreightLaneMode {
  return (
    value === "fcl" ||
    value === "lcl" ||
    value === "air" ||
    value === "ftl" ||
    value === "ltl"
  )
}
