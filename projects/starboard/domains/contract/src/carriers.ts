/** Starboard freight carriers available on rate contracts, keyed by lane mode. */
export const CATALOG_CARRIERS = [
  { slug: "msc", name: "MSC", mode: "fcl" },
  { slug: "maersk", name: "Maersk", mode: "fcl" },
  { slug: "cma-cgm", name: "CMA CGM", mode: "fcl" },
  { slug: "hapag-lloyd", name: "Hapag-Lloyd", mode: "fcl" },
  { slug: "one", name: "ONE", mode: "fcl" },
  { slug: "oocl", name: "OOCL", mode: "fcl" },
  { slug: "hls", name: "HLS — Contract API (CargoLane)", mode: "fcl" },
  { slug: "ecu-worldwide", name: "ECU Worldwide", mode: "lcl" },
  { slug: "vanguard-logistics", name: "Vanguard Logistics", mode: "lcl" },
  { slug: "odyssey", name: "Odyssey", mode: "lcl" },
] as const

export type CatalogCarrier = (typeof CATALOG_CARRIERS)[number]

export function carriersForMode(mode: string): CatalogCarrier[] {
  return CATALOG_CARRIERS.filter((carrier) => carrier.mode === mode)
}

export function carriersForModes(modes: string[]): CatalogCarrier[] {
  if (modes.length === 0) return [...CATALOG_CARRIERS]
  const selected = new Set(modes)
  return CATALOG_CARRIERS.filter((carrier) => selected.has(carrier.mode))
}
