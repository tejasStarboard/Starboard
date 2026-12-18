import {
  CaretDownIcon,
  CalendarBlankIcon,
  CurrencyDollarIcon,
  InfoIcon,
  PathIcon,
  TagIcon,
  BuildingsIcon,
  ScalesIcon,
  UserIcon,
} from "@phosphor-icons/react";
import {
  formatMoney,
  formatQuoteEventType,
  INCOTERM_OPTIONS,
  parseNumeric,
  QUOTE_EVENT_TYPES,
  type QuoteStatus,
} from "@workspace/quotes";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/collapsible";
import { Button } from "@workspace/ui/components/button";
import { ButtonGroup } from "@workspace/ui/components/button-group";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@workspace/ui/components/hover-card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip";
import { cn } from "@workspace/ui/lib/utils";
import { useMemo, useState } from "react";

import {
  CustomerCombobox,
  type CustomerOption,
} from "@/components/shared/customer-combobox";
import { DateRangePickerInput } from "@/components/shared/date-range-picker-input";
import { EventTypeCombobox } from "@/components/detail/event-type-combobox";
import { FilterCombobox } from "@/components/shared/filter-combobox";
import { LabelCombobox } from "@/components/shared/label-combobox";
import { QuoteOwnerAvatar } from "@/components/shared/quote-owner-avatar";
import {
  QuoteOwnerSelect,
  type QuoteOwnerOption,
} from "@/components/shared/quote-owner-select";
import { QuoteStatusIcon } from "@/components/shared/quote-status-icon";
import { QuoteStatusSelect } from "@/components/shared/quote-status-select";
import {
  readSidebarSectionOpen,
  writeSidebarSectionOpen,
  type SidebarSectionId,
} from "@/lib/quote-display";
import {
  CURRENCIES,
  DIRECTIONS,
  FREQUENCIES,
  type QuoteDraftFormValues,
} from "@/lib/quote-form-schema";
import type { BookingRequest, QuoteEvent } from "@/lib/quotes-api";

const ACTIVITY_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/** DD MMM YYYY HH MM SS */
function formatActivityDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const dd = String(date.getDate()).padStart(2, "0");
  const mmm = ACTIVITY_MONTHS[date.getMonth()];
  const yyyy = String(date.getFullYear());
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  const ss = String(date.getSeconds()).padStart(2, "0");
  return `${dd} ${mmm} ${yyyy} ${hh}:${mm}:${ss}`;
}

function eventDay(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 10);
  const yyyy = String(date.getFullYear());
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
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

function ActivitySection({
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
  const [typeFilter, setTypeFilter] = useState<string[]>([]);
  const [rangeStart, setRangeStart] = useState("");
  const [rangeEnd, setRangeEnd] = useState("");

  const ownersById = useMemo(
    () => new Map(owners.map((owner) => [owner.id, owner])),
    [owners],
  );

  const typeOptions = useMemo(() => {
    const present = new Set(events.map((event) => event.type));
    const known = QUOTE_EVENT_TYPES.filter((type) => present.has(type));
    const unknown = [...present]
      .filter((type) => !(QUOTE_EVENT_TYPES as readonly string[]).includes(type))
      .sort((a, b) => a.localeCompare(b));
    return [...known, ...unknown].map((type) => ({
      value: type,
      label: formatQuoteEventType(type),
    }));
  }, [events]);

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
        <div className="flex flex-col gap-2">
          <EventTypeCombobox
            value={typeFilter}
            options={typeOptions}
            onValueChange={setTypeFilter}
            placeholder="Search event type"
            aria-label="Filter events by type"
          />
          <DateRangePickerInput
            startDate={rangeStart}
            endDate={rangeEnd}
            opens="left"
            placeholder="Filter by date"
            aria-label="Filter activity by date"
            onRangeChange={({ startDate, endDate }) => {
              setRangeStart(startDate);
              setRangeEnd(endDate);
            }}
          />
        </div>
      ) : null}

      {filteredBookings.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <h3 className="px-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            Booking requests
          </h3>
          <ul className="space-y-2 text-sm">
            {filteredBookings.map((booking) => (
              <li
                key={booking.id}
                className="flex items-start justify-between gap-2 border-b border-border/60 px-1 pb-2 last:border-0"
              >
                <span className="min-w-0">
                  {booking.channel} · {booking.status} ·{" "}
                  {booking.lines.length} lines
                </span>
                <span className="shrink-0 text-[11px] text-muted-foreground">
                  {new Date(booking.createdAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {filteredEvents.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <h3 className="px-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            Events
          </h3>
          <ul className="space-y-2 text-sm">
            {filteredEvents.map((event) => {
              const actor = resolveActor(event.actorUserId, ownersById);
              return (
                <li
                  key={event.id}
                  className="flex items-start justify-between gap-2 border-b border-border/60 px-1 pb-2 last:border-0"
                >
                  <span className="flex min-w-0 items-start gap-2">
                    <HoverCard>
                      <HoverCardTrigger
                        render={
                          <button
                            type="button"
                            className="mt-0.5 shrink-0 rounded-full outline-none focus-visible:ring-1 focus-visible:ring-ring"
                            aria-label={actor.name}
                          />
                        }
                      >
                        <QuoteOwnerAvatar
                          name={actor.name}
                          size="sm"
                          className="size-5 text-[9px]"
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
                    <span className="min-w-0 font-medium">
                      {formatQuoteEventType(event.type)}
                    </span>
                  </span>
                  <span className="shrink-0 tabular-nums text-[11px] text-muted-foreground">
                    {formatActivityDateTime(event.createdAt)}
                  </span>
                </li>
              );
            })}
          </ul>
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
        <p className="px-1 text-[11px] text-muted-foreground">
          Revises quote {supersedesQuoteId}
        </p>
      ) : null}
    </div>
  );
}

function SidebarSection({
  id,
  title,
  defaultOpen = true,
  grow = true,
  children,
}: {
  id: SidebarSectionId;
  title: string;
  defaultOpen?: boolean;
  /** When open, share remaining sidebar height and scroll inside. */
  grow?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(() =>
    readSidebarSectionOpen(id, defaultOpen),
  );

  return (
    <Collapsible
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        writeSidebarSectionOpen(id, next);
      }}
      className={cn(
        "flex min-h-0 flex-col border-b border-border/80 last:border-b-0",
        open && grow && "flex-1",
        open && !grow && "shrink-0",
        !open && "shrink-0",
      )}
    >
      <CollapsibleTrigger className="group flex h-7 w-full shrink-0 items-center gap-1 bg-muted/40 px-2 text-left hover:bg-muted/70">
        <CaretDownIcon
          className={cn(
            "size-3 shrink-0 text-muted-foreground transition-transform",
            !open && "-rotate-90",
          )}
        />
        <span className="truncate text-[11px] font-semibold tracking-wide text-foreground uppercase">
          {title}
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent
        className={cn(
          "flex min-h-0 flex-col overflow-hidden",
          open && grow && "flex-1",
        )}
      >
        <div
          className={cn(
            "min-h-0 px-3 py-2",
            grow ? "flex-1 overflow-y-auto" : "overflow-y-auto",
          )}
        >
          {children}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

function PropertyItem({
  icon,
  label,
  infoTooltip,
  children,
  className,
}: {
  icon: React.ReactNode;
  label: string;
  infoTooltip?: string | null;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid min-h-8 grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] items-center gap-2 px-1 py-0.5",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
        <span className="flex size-4 shrink-0 items-center justify-center [&_svg]:size-3.5">
          {icon}
        </span>
        <span className="truncate text-xs">{label}</span>
        {infoTooltip ? (
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  className="inline-flex shrink-0 text-muted-foreground hover:text-foreground"
                  aria-label={`${label} info`}
                />
              }
            >
              <InfoIcon className="size-3.5" weight="fill" />
            </TooltipTrigger>
            <TooltipContent side="top">{infoTooltip}</TooltipContent>
          </Tooltip>
        ) : null}
      </div>
      <div className="flex min-w-0 items-center justify-end [&_[data-slot=combobox-input]]:text-right">
        {children}
      </div>
    </div>
  );
}

type QuotePropertiesPanelProps = {
  disabled?: boolean;
  status: string;
  ownerUserId: string | null;
  ownerName?: string | null;
  owners: QuoteOwnerOption[];
  customerOptions?: CustomerOption[];
  labelSuggestions?: string[];
  sellTotal: string | null;
  buyTotal: string | null;
  displayCurrency: string;
  events?: QuoteEvent[];
  bookings?: BookingRequest[];
  supersedesQuoteId?: string | null;
  values: Pick<
    QuoteDraftFormValues,
    | "customerName"
    | "validFrom"
    | "validTo"
    | "incoterm"
    | "direction"
    | "displayCurrency"
    | "frequency"
    | "pricingTierId"
    | "labels"
  >;
  tierOptions: Array<{ value: string; label: string }>;
  appliedTierName: string | null;
  onChange: <K extends keyof QuoteDraftFormValues>(
    key: K,
    value: QuoteDraftFormValues[K],
  ) => void;
  onStatusChange: (status: QuoteStatus) => void | Promise<void>;
  onOwnerChange: (ownerUserId: string | null) => void | Promise<void>;
};

export function QuotePropertiesPanel({
  disabled = false,
  status,
  ownerUserId,
  ownerName,
  owners,
  customerOptions = [],
  labelSuggestions = [],
  sellTotal,
  buyTotal,
  displayCurrency,
  events = [],
  bookings = [],
  supersedesQuoteId = null,
  values,
  tierOptions,
  appliedTierName,
  onChange,
  onStatusChange,
  onOwnerChange,
}: QuotePropertiesPanelProps) {
  return (
    <aside className="flex h-full min-h-0 w-full flex-col overflow-hidden border-t bg-card/30 lg:border-t-0 lg:border-l">
      <SidebarSection id="properties" title="Properties">
        <div className="flex flex-col gap-0.5">
          <PropertyItem icon={<BuildingsIcon />} label="Customer">
            <CustomerCombobox
              value={values.customerName}
              options={customerOptions}
              disabled={disabled}
              placeholder="Select customer"
              aria-label="Customer"
              className="w-full max-w-full"
              onValueChange={(next) => onChange("customerName", next)}
            />
          </PropertyItem>

          <PropertyItem icon={<CalendarBlankIcon />} label="Validity">
            <DateRangePickerInput
              startDate={values.validFrom}
              endDate={values.validTo}
              disabled={disabled}
              variant="ghost"
              opens="left"
              placeholder="Select validity"
              aria-label="Validity period"
              className="w-full max-w-full"
              onRangeChange={({ startDate, endDate }) => {
                onChange("validFrom", startDate);
                onChange("validTo", endDate);
              }}
            />
          </PropertyItem>
          
          <PropertyItem
            icon={<QuoteStatusIcon status={status} />}
            label="Status"
          >
            <QuoteStatusSelect
              status={status}
              disabled={disabled}
              variant="field"
              onStatusChange={onStatusChange}
            />
          </PropertyItem>

          <PropertyItem icon={<UserIcon />} label="Assignee">
            <QuoteOwnerSelect
              ownerUserId={ownerUserId}
              ownerName={ownerName}
              owners={owners}
              disabled={disabled}
              variant="field"
              onOwnerChange={onOwnerChange}
            />
          </PropertyItem>

          <PropertyItem icon={<ScalesIcon />} label="Incoterm">
            <FilterCombobox
              value={values.incoterm}
              options={[...INCOTERM_OPTIONS]}
              emptyLabel="None"
              placeholder="Search Incoterm"
              aria-label="Incoterm"
              disabled={disabled}
              className="w-full"
              onValueChange={(value) =>
                onChange(
                  "incoterm",
                  (value as QuoteDraftFormValues["incoterm"]) || "",
                )
              }
            />
          </PropertyItem>

          <PropertyItem icon={<PathIcon />} label="Direction">
            <ButtonGroup aria-label="Direction" className="justify-end">
              {DIRECTIONS.map((direction) => {
                const selected = values.direction === direction.value;
                return (
                  <Button
                    key={direction.value}
                    type="button"
                    size="sm"
                    variant={selected ? "default" : "outline"}
                    disabled={disabled}
                    aria-pressed={selected}
                    className="h-7 px-2.5 text-xs"
                    onClick={() =>
                      onChange(
                        "direction",
                        selected
                          ? ""
                          : (direction.value as QuoteDraftFormValues["direction"]),
                      )
                    }
                  >
                    {direction.label}
                  </Button>
                );
              })}
            </ButtonGroup>
          </PropertyItem>

          <PropertyItem icon={<CurrencyDollarIcon />} label="Currency">
            <FilterCombobox
              value={values.displayCurrency}
              options={CURRENCIES.map((currency) => ({
                value: currency,
                label: currency,
              }))}
              includeEmpty={false}
              placeholder="Currency"
              aria-label="Currency"
              disabled={disabled}
              className="w-full"
              onValueChange={(value) =>
                onChange("displayCurrency", value || "USD")
              }
            />
          </PropertyItem>

          <PropertyItem icon={<CalendarBlankIcon />} label="Frequency">
            <FilterCombobox
              value={values.frequency}
              options={FREQUENCIES.map((item) => ({
                value: item.value,
                label: item.label,
              }))}
              includeEmpty={false}
              placeholder="Frequency"
              aria-label="Frequency"
              disabled={disabled}
              className="w-full"
              onValueChange={(value) =>
                onChange(
                  "frequency",
                  (value as QuoteDraftFormValues["frequency"]) || "once",
                )
              }
            />
          </PropertyItem>

          <PropertyItem
            icon={<TagIcon />}
            label="Pricing"
            infoTooltip={
              appliedTierName ? `Applied: ${appliedTierName}` : null
            }
          >
            <FilterCombobox
              value={values.pricingTierId}
              options={tierOptions}
              emptyLabel="Default 10%"
              placeholder="Pricing tier"
              aria-label="Pricing tier"
              disabled={disabled}
              className="w-full"
              onValueChange={(value) => onChange("pricingTierId", value)}
            />
          </PropertyItem>
        </div>
      </SidebarSection>

      <SidebarSection id="labels" title="Labels">
        <LabelCombobox
          value={values.labels}
          suggestions={labelSuggestions}
          disabled={disabled}
          placeholder="Search or add label"
          aria-label="Labels"
          onValueChange={(next) => onChange("labels", next)}
        />
      </SidebarSection>

      <SidebarSection id="totals" title="Totals" grow={false}>
        <div className="flex flex-col gap-0.5">
          <PropertyItem icon={<CurrencyDollarIcon />} label="Sell">
            <span className="font-medium tabular-nums text-sm">
              {formatMoney(parseNumeric(sellTotal), displayCurrency)}
            </span>
          </PropertyItem>
          <PropertyItem icon={<CurrencyDollarIcon />} label="Buy">
            <span className="tabular-nums text-sm text-muted-foreground">
              {formatMoney(parseNumeric(buyTotal), displayCurrency)}
            </span>
          </PropertyItem>
        </div>
      </SidebarSection>

      <SidebarSection id="activity" title="Activity">
        <ActivitySection
          events={events}
          bookings={bookings}
          owners={owners}
          supersedesQuoteId={supersedesQuoteId}
        />
      </SidebarSection>
    </aside>
  );
}
