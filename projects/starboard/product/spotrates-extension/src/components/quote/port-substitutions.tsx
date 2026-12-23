import type { FclPortSubstitution } from "@/rates/fcl/types"

/** Says when a carrier searched from another port than the one chosen. */
export function PortSubstitutions({ items }: { items: FclPortSubstitution[] }) {
  if (items.length === 0) return null

  return (
    <ul className="flex flex-col gap-2">
      {items.map((item) => (
        <li
          key={`${item.carrierName} ${item.role}`}
          className="border border-border px-3 py-2"
        >
          <p className="text-xs font-medium">
            {item.carrierName} used {item.used} as {item.role}
          </p>
          <p className="text-xs text-muted-foreground">
            {item.distanceKm === null
              ? `Instead of ${item.requested}`
              : `${item.distanceKm} km from ${item.requested}`}
          </p>
        </li>
      ))}
    </ul>
  )
}
