export type CarrierCatalogRecord = {
  id: string
  slug: string
  name: string
  type: string
  sortOrder: number
  isActive: boolean
}

/** Starboard freight carrier catalog. Product code owns this list. */
export const STARBOARD_CARRIERS: readonly CarrierCatalogRecord[] = [
  {
    id: "msc",
    slug: "msc",
    name: "MSC",
    type: "FCL",
    sortOrder: 1,
    isActive: true,
  },
  {
    id: "maersk",
    slug: "maersk",
    name: "Maersk",
    type: "FCL",
    sortOrder: 2,
    isActive: true,
  },
  {
    id: "cma-cgm",
    slug: "cma-cgm",
    name: "CMA CGM",
    type: "FCL",
    sortOrder: 3,
    isActive: true,
  },
  {
    id: "hapag-lloyd",
    slug: "hapag-lloyd",
    name: "Hapag-Lloyd",
    type: "FCL",
    sortOrder: 4,
    isActive: true,
  },
  {
    id: "one",
    slug: "one",
    name: "ONE",
    type: "FCL",
    sortOrder: 5,
    isActive: true,
  },
  {
    id: "oocl",
    slug: "oocl",
    name: "OOCL",
    type: "FCL",
    sortOrder: 6,
    isActive: true,
  },
  {
    id: "hls",
    slug: "hls",
    name: "HLS — Contract API (CargoLane)",
    type: "FCL",
    sortOrder: 7,
    isActive: true,
  },
  {
    id: "ecu-worldwide",
    slug: "ecu-worldwide",
    name: "ECU Worldwide",
    type: "LCL",
    sortOrder: 8,
    isActive: true,
  },
  {
    id: "vanguard-logistics",
    slug: "vanguard-logistics",
    name: "Vanguard Logistics",
    type: "LCL",
    sortOrder: 9,
    isActive: true,
  },
  {
    id: "odyssey",
    slug: "odyssey",
    name: "Odyssey",
    type: "LCL",
    sortOrder: 10,
    isActive: true,
  },
]

export function listActiveCarriers(): CarrierCatalogRecord[] {
  return STARBOARD_CARRIERS.filter((carrier) => carrier.isActive).slice()
}

export function getActiveCarrierBySlug(
  slug: string
): CarrierCatalogRecord | null {
  return (
    STARBOARD_CARRIERS.find(
      (carrier) => carrier.slug === slug && carrier.isActive
    ) ?? null
  )
}
