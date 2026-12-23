import type { ContainerLoad, FclContainerType } from "@/quote/containers"

export const ONE_FURNITURE_COMMODITY = "340520"

export type OneContainerSpec = {
  cargoType: "DR"
  equipmentIsoCode: string
  equipmentDisplayName: string
  equipmentName: string
  equipmentSize: string
  equipmentONECntrTpSz: string
}

const ONE_CONTAINERS: Partial<Record<FclContainerType, OneContainerSpec>> = {
  "20GP": {
    cargoType: "DR",
    equipmentIsoCode: "22G1",
    equipmentDisplayName: "DRY 20",
    equipmentName: "DRY 20",
    equipmentSize: "20",
    equipmentONECntrTpSz: "D2",
  },
  "40GP": {
    cargoType: "DR",
    equipmentIsoCode: "42G1",
    equipmentDisplayName: "DRY 40",
    equipmentName: "DRY 40",
    equipmentSize: "40",
    equipmentONECntrTpSz: "D4",
  },
  "40HC": {
    cargoType: "DR",
    equipmentIsoCode: "45G1",
    equipmentDisplayName: "DRY 40H",
    equipmentName: "DRY 40H",
    equipmentSize: "40H",
    equipmentONECntrTpSz: "D5",
  },
}

const STARBOARD_BY_ISO: Record<string, FclContainerType> = {
  "22G1": "20GP",
  "42G1": "40GP",
  "45G1": "40HC",
}

export function oneContainerSpec(
  containerType: FclContainerType
): OneContainerSpec {
  const spec = ONE_CONTAINERS[containerType]
  if (!spec) {
    throw new Error("This container type is not available on ONE.")
  }
  return spec
}

export function starboardContainerType(isoCode: string | null): string | null {
  if (!isoCode) {
    return null
  }
  return STARBOARD_BY_ISO[isoCode] ?? isoCode
}

export function oneContainerPayload(container: ContainerLoad) {
  const spec = oneContainerSpec(container.containerType)
  return {
    ...spec,
    quantity: container.qty,
    unit: "KGS",
    cargoWeight: String(container.weightKg),
    isSoc: false,
    isFoodGrade: false,
  }
}
