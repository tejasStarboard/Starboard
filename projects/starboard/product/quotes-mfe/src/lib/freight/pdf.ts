import type { Cargo } from "@/lib/quotes-api.types"

export function freightCargoPdfLabel(cargo: Cargo): string {
  return (
    [
      cargo.containerType,
      cargo.cargoType,
      cargo.pieces != null ? `${cargo.pieces} pcs` : null,
      cargo.weightKg ? `${cargo.weightKg} kg` : null,
    ]
      .filter(Boolean)
      .join(" · ") || "Cargo"
  )
}
