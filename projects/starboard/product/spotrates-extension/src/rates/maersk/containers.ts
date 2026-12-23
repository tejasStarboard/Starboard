import type { FclContainerType } from "@/quote/containers"

export type MaerskContainerSpec = {
  isoCode: string
  size: string
  type: string
  isReefer: boolean
  isNonOperatingReefer: boolean
  sizeType: string
  label: string
}

const MAERSK_CONTAINERS: Partial<
  Record<FclContainerType, MaerskContainerSpec>
> = {
  "20GP": {
    isoCode: "22G1",
    size: "20",
    type: "DRY",
    isReefer: false,
    isNonOperatingReefer: false,
    sizeType: "20DRY",
    label: "20 Dry Standard",
  },
  "20OT": {
    isoCode: "22U1",
    size: "20",
    type: "OPEN",
    isReefer: false,
    isNonOperatingReefer: false,
    sizeType: "20OPEN",
    label: "20 Open Top",
  },
  "40GP": {
    isoCode: "42G1",
    size: "40",
    type: "DRY",
    isReefer: false,
    isNonOperatingReefer: false,
    sizeType: "40DRY",
    label: "40 Dry Standard",
  },
  "40HC": {
    isoCode: "45G1",
    size: "40",
    type: "HDRY",
    isReefer: false,
    isNonOperatingReefer: false,
    sizeType: "40HDRY",
    label: "40 Dry High",
  },
  "40OT": {
    isoCode: "42U1",
    size: "40",
    type: "OPEN",
    isReefer: false,
    isNonOperatingReefer: false,
    sizeType: "40OPEN",
    label: "40 Open Top",
  },
  "45HC": {
    isoCode: "L5G1",
    size: "45",
    type: "HDRY",
    isReefer: false,
    isNonOperatingReefer: false,
    sizeType: "45HDRY",
    label: "45 Dry High",
  },
  "20REEF": {
    isoCode: "22R1",
    size: "20",
    type: "REEF",
    isReefer: true,
    isNonOperatingReefer: false,
    sizeType: "20REEF",
    label: "20 Reefer Standard",
  },
  "40RH": {
    isoCode: "45R1",
    size: "40",
    type: "HREF",
    isReefer: true,
    isNonOperatingReefer: false,
    sizeType: "40HREF",
    label: "40 Reefer High",
  },
  "20TK": {
    isoCode: "22T3",
    size: "20",
    type: "TANK",
    isReefer: false,
    isNonOperatingReefer: false,
    sizeType: "20TANK",
    label: "20 Tank",
  },
}

const SIZE_TYPE_TO_STARBOARD: Record<string, FclContainerType> = {
  "20DRY": "20GP",
  "20OPEN": "20OT",
  "40DRY": "40GP",
  "40HDRY": "40HC",
  "40OPEN": "40OT",
  "45HDRY": "45HC",
  "20REEF": "20REEF",
  "40HREF": "40RH",
  "20TANK": "20TK",
}

export function maerskContainerSpec(
  containerType: FclContainerType
): MaerskContainerSpec {
  const spec = MAERSK_CONTAINERS[containerType]
  if (!spec) {
    throw new Error("This container type is not available on Maersk.")
  }
  return spec
}

export function starboardContainerType(sizeType: string | null): string {
  if (!sizeType) {
    return "Container"
  }
  return SIZE_TYPE_TO_STARBOARD[sizeType] ?? sizeType
}

export function maerskContainerLabel(sizeType: string | null): string {
  if (!sizeType) {
    return "Container"
  }
  const mapped = SIZE_TYPE_TO_STARBOARD[sizeType]
  if (!mapped) {
    return sizeType
  }
  return MAERSK_CONTAINERS[mapped]?.label ?? mapped
}
