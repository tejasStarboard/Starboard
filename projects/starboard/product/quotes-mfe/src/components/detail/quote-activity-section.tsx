import { formatQuoteEventType, QUOTE_EVENT_TYPES } from "@workspace/quotes"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@workspace/ui/components/hover-card"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@workspace/ui/components/item"
import { useMemo, useState } from "react"

import { DateRangePickerInput } from "@workspace/ui/components/date-range-picker-input"
import {
  EventTypeCombobox,
  EventTypeSelectedPills,
} from "@/components/detail/event-type-combobox"
import { QuoteOwnerAvatar } from "@/components/shared/quote-owner-avatar"
import type { QuoteOwnerOption } from "@/components/shared/quote-owner-select"
import { useQuoteOwnersById } from "@/hooks/use-quote-owners-by-id"
import type { QuoteEvent } from "@/lib/quotes-api"

const activityDateTime = new Intl.DateTimeFormat(undefined, {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
})

function formatActivityDateTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return activityDateTime.format(date)
}

function eventDay(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value.slice(0, 10)
  const yyyy = String(date.getFullYear())
  const mm = String(date.getMonth() + 1).padStart(2, "0")
  const dd = String(date.getDate()).padStart(2, "0")
  return `${yyyy}-${mm}-${dd}`
}

function toLocalYmd(date: Date): string {
  const yyyy = String(date.getFullYear())
  const mm = String(date.getMonth() + 1).padStart(2, "0")
  const dd = String(date.getDate()).padStart(2, "0")
  return `${yyyy}-${mm}-${dd}`
}

function defaultActivityDateRange(): { start: string; end: string } {
  const end = new Date()
  const start = new Date()
  start.setDate(end.getDate() - 30)
  return { start: toLocalYmd(start), end: toLocalYmd(end) }
}

function eventInDateRange(
  createdAt: string,
  startDate: string,
  endDate: string
): boolean {
  if (!startDate && !endDate) return true
  const day = eventDay(createdAt)
  if (startDate && day < startDate) return false
  if (endDate && day > endDate) return false
  return true
}

function resolveActor(
  actorUserId: string | null,
  ownersById: Map<string, QuoteOwnerOption>
): { name: string; email: string | null } {
  if (!actorUserId) return { name: "System", email: null }
  const owner = ownersById.get(actorUserId)
  return {
    name: owner?.name.trim() || actorUserId,
    email: owner?.email?.trim() || null,
  }
}

export function ActivitySection({
  events,
  owners,
  supersedesQuoteId,
}: {
  events: QuoteEvent[]
  owners: QuoteOwnerOption[]
  supersedesQuoteId: string | null
}) {
  const initialRange = useMemo(() => defaultActivityDateRange(), [])
  const [typeFilter, setTypeFilter] = useState<string[]>([])
  const [rangeStart, setRangeStart] = useState(initialRange.start)
  const [rangeEnd, setRangeEnd] = useState(initialRange.end)

  const ownersById = useQuoteOwnersById(owners)

  const typeOptions = useMemo(() => {
    const present = new Set(events.map((event) => event.type))
    const unknown = [...present]
      .filter(
        (type) => !(QUOTE_EVENT_TYPES as readonly string[]).includes(type)
      )
      .sort((a, b) => a.localeCompare(b))
    return [...QUOTE_EVENT_TYPES, ...unknown].map((type) => ({
      value: type,
      label: formatQuoteEventType(type),
    }))
  }, [events])

  const filteredEvents = useMemo(() => {
    const types = new Set(typeFilter)
    return events.filter((event) => {
      if (types.size > 0 && !types.has(event.type)) return false
      return eventInDateRange(event.createdAt, rangeStart, rangeEnd)
    })
  }, [events, rangeEnd, rangeStart, typeFilter])

  const hasActivity = events.length > 0
  const hasVisible = filteredEvents.length > 0

  return (
    <div className="flex flex-col gap-3">
      {hasActivity ? (
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex min-w-0 items-center gap-2">
            <EventTypeCombobox
              value={typeFilter}
              options={typeOptions}
              onValueChange={setTypeFilter}
              showPills={false}
              placeholder="Search event type"
              aria-label="Filter events by type"
              className="min-w-0 flex-1"
            />
            <DateRangePickerInput
              startDate={rangeStart}
              endDate={rangeEnd}
              opens="left"
              placeholder="Filter by date"
              aria-label="Filter activity by date"
              className="min-w-0 flex-1"
              onRangeChange={({ startDate, endDate }) => {
                setRangeStart(startDate)
                setRangeEnd(endDate)
              }}
            />
          </div>
          <EventTypeSelectedPills
            value={typeFilter}
            options={typeOptions}
            onRemove={(value) =>
              setTypeFilter((prev) => prev.filter((item) => item !== value))
            }
          />
        </div>
      ) : null}

      {filteredEvents.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <ItemGroup className="gap-0">
            {filteredEvents.map((event) => {
              const actor = resolveActor(event.actorUserId, ownersById)
              return (
                <Item
                  key={event.id}
                  size="xs"
                  className="border-b border-border/60 px-1 py-2 last:border-b-0"
                >
                  <ItemMedia>
                    <HoverCard>
                      <HoverCardTrigger
                        render={
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            className="size-5 shrink-0 rounded-full p-0"
                            aria-label={actor.name}
                          />
                        }
                      >
                        <QuoteOwnerAvatar
                          name={actor.name}
                          size="sm"
                          className="size-5 text-[10px]"
                        />
                      </HoverCardTrigger>
                      <HoverCardContent
                        side="left"
                        align="start"
                        className="w-56 p-3"
                      >
                        <div className="flex items-start gap-2.5">
                          <QuoteOwnerAvatar
                            name={actor.name}
                            size="default"
                            className="shrink-0"
                          />
                          <div className="min-w-0 space-y-0.5">
                            <ItemTitle className="text-sm">
                              {actor.name}
                            </ItemTitle>
                            {actor.email ? (
                              <ItemDescription className="truncate">
                                {actor.email}
                              </ItemDescription>
                            ) : null}
                          </div>
                        </div>
                      </HoverCardContent>
                    </HoverCard>
                  </ItemMedia>
                  <ItemContent className="min-w-0 gap-0">
                    <ItemTitle>{formatQuoteEventType(event.type)}</ItemTitle>
                  </ItemContent>
                  <ItemActions>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {formatActivityDateTime(event.createdAt)}
                    </span>
                  </ItemActions>
                </Item>
              )
            })}
          </ItemGroup>
        </div>
      ) : null}

      {!hasActivity ? (
        <Empty className="border-0 p-2">
          <EmptyHeader>
            <EmptyTitle>No activity yet</EmptyTitle>
            <EmptyDescription>
              Quote changes appear here after you save.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : !hasVisible ? (
        <Empty className="border-0 p-2">
          <EmptyHeader>
            <EmptyTitle>No activity matches these filters</EmptyTitle>
            <EmptyDescription>
              Clear the filters to see every event.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : null}

      {supersedesQuoteId ? (
        <p className="px-1 text-xs text-muted-foreground">
          Revises quote {supersedesQuoteId}
        </p>
      ) : null}
    </div>
  )
}
