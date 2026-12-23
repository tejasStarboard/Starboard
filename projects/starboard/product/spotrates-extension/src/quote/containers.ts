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

export const FCL_DEFAULT_WEIGHT_KG = 10000

export type ContainerLoad = {
  containerType: FclContainerType
  qty: number
  weightKg: number
}

export function defaultContainerLoad(
  containerType: FclContainerType
): ContainerLoad {
  return {
    containerType,
    qty: 1,
    weightKg: FCL_DEFAULT_WEIGHT_KG,
  }
}

export function containerTypeLabel(type: string): string {
  if (type === "20REEF") return "20RF"
  if (type === "40REEF") return "40RF"
  return type
}
