import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
} from "@workspace/ui/components/item"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { Spinner } from "@workspace/ui/components/spinner"

import { CARRIERS, type Carrier } from "@/carriers/catalog"

export function CarrierStatusLoading({
  carriers = CARRIERS,
}: {
  carriers?: readonly Carrier[]
}) {
  return (
    <div className="flex flex-col gap-2" aria-busy="true" aria-live="polite">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Spinner />
        Checking logins…
      </div>
      <ItemGroup className="gap-0 overflow-hidden border border-border">
        {carriers.map((carrier) => (
          <Item
            key={carrier.id}
            className="rounded-none border-x-0 border-t border-b-0 border-border first:border-t-0"
          >
            <ItemContent className="gap-1.5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-32" />
            </ItemContent>
            <ItemActions>
              <Skeleton className="h-7 w-16" />
            </ItemActions>
          </Item>
        ))}
      </ItemGroup>
    </div>
  )
}
