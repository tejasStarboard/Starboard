/** Catalog equipment types keyed by lane mode. Modes without a list stay empty. */
export const CATALOG_EQUIPMENT = {
  fcl: [
    "20GP",
    "20OT",
    "40GP",
    "40HC",
    "40OT",
    "45GP",
    "45HC",
    "20REEF",
    "40REEF",
    "40RH",
    "40NOR",
    "20TK",
  ],
  lcl: [],
  air: [],
  ftl: [],
  ltl: [],
} as const

export function equipmentForModes(modes: string[]): string[] {
  const selected = modes.length > 0 ? modes : Object.keys(CATALOG_EQUIPMENT)
  const seen = new Set<string>()
  const items: string[] = []
  for (const mode of selected) {
    const list = CATALOG_EQUIPMENT[mode as keyof typeof CATALOG_EQUIPMENT] ?? []
    for (const equipment of list) {
      if (seen.has(equipment)) continue
      seen.add(equipment)
      items.push(equipment)
    }
  }
  return items
}
