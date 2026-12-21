export function chargeEquipmentTypes(
  equipmentType: string | null | undefined
): string[] {
  if (!equipmentType?.trim()) return []
  const seen = new Set<string>()
  const types: string[] = []
  for (const part of equipmentType.split(",")) {
    const type = part.trim()
    if (!type) continue
    const key = type.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    types.push(type)
  }
  return types
}

export function serializeChargeEquipment(types: string[]): string | null {
  const normalized = chargeEquipmentTypes(types.join(","))
  return normalized.length > 0 ? normalized.join(",") : null
}

export function chargeAppliesToEquipment(
  charge: { equipmentType?: string | null },
  equipmentType: string
) {
  const types = chargeEquipmentTypes(charge.equipmentType)
  if (types.length === 0) return true
  const needle = equipmentType.trim().toLowerCase()
  return types.some((type) => type.toLowerCase() === needle)
}

export function chargeEquipmentLabel(equipmentType: string | null | undefined) {
  const types = chargeEquipmentTypes(equipmentType)
  return types.length > 0 ? types.join(", ") : "All equipment"
}
