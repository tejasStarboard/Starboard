export const CARGO_TYPES = ["box", "pallet", "crate", "weight"] as const

export type CargoType = (typeof CARGO_TYPES)[number]

export const CARGO_TYPE_LABELS: Record<CargoType, string> = {
  box: "Box",
  pallet: "Pallet",
  crate: "Crate",
  weight: "Weight/Volume",
}

export const CARGO_FLAGS = [
  ["prePalletized", "Pre-palletized"],
  ["isStackable", "Stackable"],
  ["isHazmat", "Hazmat"],
  ["isFragile", "Fragile"],
] as const

export type CargoFlagKey = (typeof CARGO_FLAGS)[number][0]

export type CargoDraftSeed = {
  id: string
  cargoType: CargoType
  pieces: string
  weightKg: string
  lengthCm: string
  widthCm: string
  heightCm: string
  volumeCbm: string
  isHazmat: boolean
  isStackable: boolean
  isFragile: boolean
  prePalletized: boolean
}

export function createEmptyCargoItem(
  overrides: Partial<CargoDraftSeed> = {}
): CargoDraftSeed {
  return {
    id: crypto.randomUUID(),
    cargoType: "pallet",
    pieces: "1",
    weightKg: "",
    lengthCm: "",
    widthCm: "",
    heightCm: "",
    volumeCbm: "",
    isHazmat: false,
    isStackable: true,
    isFragile: false,
    prePalletized: false,
    ...overrides,
  }
}

export function isCargoType(
  value: string | null | undefined
): value is CargoType {
  return CARGO_TYPES.includes(value as CargoType)
}
