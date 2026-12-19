export const FCL_CONTAINER_TYPES = [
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
] as const

export type FclContainerType = (typeof FCL_CONTAINER_TYPES)[number]

export function containerTypeLabel(type: string): string {
  if (type === "20REEF") return "20RF"
  if (type === "40REEF") return "40RF"
  return type
}
