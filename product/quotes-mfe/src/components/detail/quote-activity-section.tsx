import {
  formatQuoteEventType,
  QUOTE_EVENT_TYPES,
} from "@workspace/quotes";
import { Button } from "@workspace/ui/components/button";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@workspace/ui/components/hover-card";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@workspace/ui/components/item";
import { useEffect, useMemo, useState } from "react";

import { DateRangePickerInput } from "@/components/shared/date-range-picker-input";
import {
  EventTypeCombobox,
  EventTypeSelectedPills,
} from "@/components/detail/event-type-combobox";
import { QuoteOwnerAvatar } from "@/components/shared/quote-owner-avatar";
import type { QuoteOwnerOption } from "@/components/shared/quote-owner-select";
import { useQuoteOwnersById } from "@/hooks/use-quote-owners-by-id";
import type { BookingRequest, QuoteEvent } from "@/lib/quotes-api";

const activityDateTime = new Intl.DateTimeFormat(undefined, {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

const bookingDateTime = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

function formatActivityDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return activityDateTime.format(date);
}

function formatBookingDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return bookingDateTime.format(date);
}

function eventDay(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 10);
  const yyyy = String(date.getFullYear());
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function toLocalYmd(date: Date): string {
  const yyyy = String(date.getFullYear());
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function defaultActivityDateRange(): { start: string; end: string } {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 30);
  return { start: toLocalYmd(start), end: toLocalYmd(end) };
}

function eventInDateRange(
  createdAt: string,
  startDate: string,
  endDate: string,
): boolean {
  if (!startDate && !endDate) return true;
  const day = eventDay(createdAt);
  if (startDate && day < startDate) return false;
  if (endDate && day > endDate) return false;
  return true;
}

function resolveActor(
  actorUserId: string | null,
  ownersById: Map<string, QuoteOwnerOption>,
): { name: string; email: string | null } {
  if (!actorUserId) return { name: "System", email: null };
  const owner = ownersById.get(actorUserId);
  return {
    name: owner?.name.trim() || actorUserId,
    email: owner?.email?.trim() || null,
  };
}

export function ActivitySection({
  events,
  bookings,
  owners,
  supersedesQuoteId,
}: {
  events: QuoteEvent[];
  bookings: BookingRequest[];
  owners: QuoteOwnerOption[];
  supersedesQuoteId: string | null;
}) {
  const initialRange = useMemo(() => defaultActivityDateRange(), []);
  const [typeFilter, setTypeFilter] = useState<string[]>([]);
  const [typesInitialized, setTypesInitialized] = useState(false);
  const [rangeStart, setRangeStart] = useState(initialRange.start);
  const [rangeEnd, setRangeEnd] = useState(initialRange.end);

  const ownersById = useQuoteOwnersById(owners);

  const typeOptions = useMemo(() => {
    const present = new Set(events.map((event) => event.type));
    const unknown = [...present]
      .filter((type) => !(QUOTE_EVENT_TYPES as readonly string[]).includes(type))
      .sort((a, b) => a.localeCompare(b));
    return [...QUOTE_EVENT_TYPES, ...unknown].map((type) => ({
      value: type,
      label: formatQuoteEventType(type),
    }));
  }, [events]);

  useEffect(() => {
    if (typesInitialized || typeOptions.length === 0) return;
    setTypeFilter(typeOptions.map((option) => option.value));
    setTypesInitialized(true);
  }, [typeOptions, typesInitialized]);

  const filteredEvents = useMemo(() => {
    const types = new Set(typeFilter);
    return events.filter((event) => {
      if (types.size > 0 && !types.has(event.type)) return false;
      return eventInDateRange(event.createdAt, rangeStart, rangeEnd);
    });
  }, [events, rangeEnd, rangeStart, typeFilter]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((booking) =>
      eventInDateRange(booking.createdAt, rangeStart, rangeEnd),
    );
  }, [bookings, rangeEnd, rangeStart]);

  const hasActivity = events.length > 0 || bookings.length > 0;
  const hasVisible =
    filteredEvents.length > 0 || filteredBookings.length > 0;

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
                setRangeStart(startDate);
                setRangeEnd(endDate);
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

      {filteredBookings.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <h3 className="px-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Booking requests
          </h3>
          <ItemGroup className="gap-0">
            {filteredBookings.map((booking) => (
              <Item
                key={booking.id}
                size="xs"
                className="border-b border-border/60 px-1 py-2 last:border-b-0"
              >
                <ItemContent className="min-w-0 gap-0">
                  <ItemTitle className="line-clamp-2 whitespace-normal">
                    {booking.channel} · {booking.status} ·{" "}
                    {booking.lines.length} lines
                  </ItemTitle>
                </ItemContent>
                <ItemActions>
                  <span className="tabular-nums text-xs text-muted-foreground">
                    {formatBookingDateTime(booking.createdAt)}
                  </span>
                </ItemActions>
              </Item>
            ))}
          </ItemGroup>
        </div>
      ) : null}

      {filteredEvents.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <ItemGroup className="gap-0">
            {filteredEvents.map((event) => {
              const actor = resolveActor(event.actorUserId, ownersById);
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
                            <p className="truncate text-sm font-medium">
                              {actor.name}
                            </p>
                            {actor.email ? (
                              <p className="truncate text-muted-foreground">
                                {actor.email}
                              </p>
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
                    <span className="tabular-nums text-xs text-muted-foreground">
                      {formatActivityDateTime(event.createdAt)}
                    </span>
                  </ItemActions>
                </Item>
              );
            })}
          </ItemGroup>
        </div>
      ) : null}

      {!hasActivity ? (
        <p className="px-1 text-sm text-muted-foreground">No activity yet.</p>
      ) : !hasVisible ? (
        <p className="px-1 text-sm text-muted-foreground">
          No activity matches these filters.
        </p>
      ) : null}

      {supersedesQuoteId ? (
        <p className="px-1 text-xs text-muted-foreground">
          Revises quote {supersedesQuoteId}
        </p>
      ) : null}
    </div>
  );
}
