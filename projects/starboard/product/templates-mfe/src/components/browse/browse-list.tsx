import type { ReactNode } from "react"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Item, ItemGroup } from "@workspace/ui/components/item"
import { Skeleton } from "@workspace/ui/components/skeleton"

import type { BrowseLayout } from "@/lib/browse-layout"

function groupClass(layout: BrowseLayout) {
  return layout === "grid"
    ? "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    : "gap-2"
}

export function BrowseList({
  loading,
  emptyTitle,
  emptyDescription,
  children,
  count,
  layout,
}: {
  loading: boolean
  emptyTitle: string
  emptyDescription: string
  children: ReactNode
  count: number
  layout: BrowseLayout
}) {
  if (loading) {
    return (
      <ItemGroup className={groupClass(layout)}>
        {Array.from({ length: layout === "grid" ? 6 : 5 }).map((_, index) => (
          <Item
            key={index}
            variant="outline"
            className={
              layout === "grid"
                ? "flex-col items-stretch p-3"
                : "items-stretch p-3"
            }
          >
            <Skeleton
              className={layout === "grid" ? "h-28 w-full" : "h-16 w-12"}
            />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-56" />
            </div>
          </Item>
        ))}
      </ItemGroup>
    )
  }

  if (count === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>{emptyTitle}</EmptyTitle>
          <EmptyDescription>{emptyDescription}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return <ItemGroup className={groupClass(layout)}>{children}</ItemGroup>
}
