import type { FclContainerType } from "@/quote/containers"

const OOCL_SIZE_TYPE: Partial<Record<FclContainerType, string>> = {
  "20GP": "20GP",
  "40GP": "40GP",
  "40HC": "40HQ",
  "20REEF": "20RF",
  "40RH": "40RQ",
}

const STARBOARD_SIZE_TYPE: Record<string, FclContainerType> = {
  "20GP": "20GP",
  "40GP": "40GP",
  "40HQ": "40HC",
  "20RF": "20REEF",
  "40RQ": "40RH",
}

export function ooclSizeType(containerType: FclContainerType): string {
  const sizeType = OOCL_SIZE_TYPE[containerType]
  if (!sizeType) {
    throw new Error("This container type is not available on OOCL.")
  }
  return sizeType
}

export function starboardContainerType(sizeType: string | null): string {
  if (!sizeType) {
    return "Container"
  }
  return STARBOARD_SIZE_TYPE[sizeType] ?? sizeType
}
