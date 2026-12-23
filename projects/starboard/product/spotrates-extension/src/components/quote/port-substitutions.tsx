import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@workspace/ui/components/item"

import type { FclPortSubstitution } from "@/rates/fcl/types"

/** Says when a carrier searched from another port than the one chosen. */
export function PortSubstitutions({ items }: { items: FclPortSubstitution[] }) {
  if (items.length === 0) return null

  return (
    <ItemGroup className="gap-2">
      {items.map((item) => (
        <Item key={`${item.carrierName} ${item.role}`} variant="outline">
          <ItemContent>
            <ItemTitle>
              {item.carrierName} used {item.used} as {item.role}
            </ItemTitle>
            <ItemDescription>
              {item.distanceKm === null
                ? `Instead of ${item.requested}`
                : `${item.distanceKm} km from ${item.requested}`}
            </ItemDescription>
          </ItemContent>
        </Item>
      ))}
    </ItemGroup>
  )
}
