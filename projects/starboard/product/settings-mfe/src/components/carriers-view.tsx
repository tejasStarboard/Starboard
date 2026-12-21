import {
  ArrowCounterClockwiseIcon,
  BuildingsIcon,
  MagnifyingGlassIcon,
  TruckIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react"
import { useSession } from "@workspace/auth/react"
import { useQueryErrorToast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
} from "@workspace/ui/components/combobox"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { useMemo, useState } from "react"

import { CarrierCard } from "@/components/carrier-card"
import { CarrierCredentialsDialog } from "@/components/carrier-credentials-dialog"
import { useCarriersQuery } from "@/hooks/use-settings-queries"
import type { CarrierListItem } from "@/lib/settings-schemas"

export function CarriersView() {
  const { session, isPending } = useSession()
  const orgId = session?.activeOrganizationId
  const query = useCarriersQuery(orgId)
  const [editing, setEditing] = useState<CarrierListItem | null>(null)
  const [search, setSearch] = useState("")
  const [selectedTypes, setSelectedTypes] = useState<string[]>([])
  const carriers = query.data

  useQueryErrorToast(query.error)

  const typeOptions = useMemo(() => {
    if (!carriers) return []
    return [...new Set(carriers.map((carrier) => carrier.type))].sort()
  }, [carriers])

  const filteredCarriers = useMemo(() => {
    if (!carriers) return []
    const needle = search.trim().toLowerCase()
    return carriers.filter((carrier) => {
      if (selectedTypes.length > 0 && !selectedTypes.includes(carrier.type)) {
        return false
      }
      if (!needle) return true
      return (
        carrier.name.toLowerCase().includes(needle) ||
        carrier.slug.toLowerCase().includes(needle) ||
        carrier.type.toLowerCase().includes(needle) ||
        (carrier.username?.toLowerCase().includes(needle) ?? false)
      )
    })
  }, [carriers, search, selectedTypes])

  if (isPending || (Boolean(orgId) && query.isPending)) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-full max-w-xl" />
        <div className="flex flex-wrap gap-4">
          <Skeleton className="h-52 min-w-0 flex-1 sm:min-w-[18rem]" />
          <Skeleton className="h-52 min-w-0 flex-1 sm:min-w-[18rem]" />
          <Skeleton className="h-52 min-w-0 flex-1 sm:min-w-[18rem]" />
        </div>
      </div>
    )
  }

  if (!orgId) {
    return (
      <Empty className="h-full bg-muted/30">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <BuildingsIcon weight="duotone" />
          </EmptyMedia>
          <EmptyTitle>No organization selected</EmptyTitle>
          <EmptyDescription className="max-w-xs text-pretty">
            Select an organization to manage carrier credentials.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  if (query.isError || !carriers) {
    return (
      <Empty className="h-full bg-muted/30">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <WarningCircleIcon weight="duotone" />
          </EmptyMedia>
          <EmptyTitle>Could not load carriers</EmptyTitle>
          <EmptyDescription className="max-w-xs text-pretty">
            Something went wrong while loading carriers. Refresh and try again.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" onClick={() => void query.refetch()}>
            <ArrowCounterClockwiseIcon data-icon="inline-start" />
            Refresh
          </Button>
        </EmptyContent>
      </Empty>
    )
  }

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex flex-wrap items-start gap-2">
        <InputGroup className="max-w-md min-w-0 flex-1 sm:min-w-[16rem]">
          <InputGroupAddon>
            <MagnifyingGlassIcon />
          </InputGroupAddon>
          <InputGroupInput
            placeholder="Search carriers…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search carriers"
          />
        </InputGroup>
        <Combobox
          items={typeOptions}
          multiple
          value={selectedTypes}
          onValueChange={(value) => setSelectedTypes(value ?? [])}
        >
          <ComboboxChips
            className="max-w-xs min-w-0 sm:min-w-[12rem]"
            aria-label="Filter by type"
          >
            <ComboboxValue>
              {selectedTypes.map((type) => (
                <ComboboxChip key={type}>{type}</ComboboxChip>
              ))}
            </ComboboxValue>
            <ComboboxChipsInput
              placeholder={selectedTypes.length > 0 ? "" : "Filter types…"}
            />
          </ComboboxChips>
          <ComboboxContent>
            <ComboboxEmpty>No types found.</ComboboxEmpty>
            <ComboboxList>
              {(type) => (
                <ComboboxItem key={type} value={type}>
                  {type}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </div>

      {filteredCarriers.length === 0 ? (
        <Empty className="h-full bg-muted/30">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <TruckIcon weight="duotone" />
            </EmptyMedia>
            <EmptyTitle>No matching carriers</EmptyTitle>
            <EmptyDescription className="max-w-xs text-pretty">
              Try a different search or type filter.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex flex-wrap gap-4">
          {filteredCarriers.map((carrier) => (
            <CarrierCard
              key={carrier.id}
              carrier={carrier}
              selected={editing?.slug === carrier.slug}
              onSelect={() => setEditing(carrier)}
            />
          ))}
        </div>
      )}

      <CarrierCredentialsDialog
        carrier={editing}
        orgId={orgId}
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null)
        }}
      />
    </div>
  )
}
