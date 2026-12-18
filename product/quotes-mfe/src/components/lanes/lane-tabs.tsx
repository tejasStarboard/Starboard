import {
  AirplaneIcon,
  CopyIcon,
  EyeIcon,
  ListIcon,
  PackageIcon,
  PlusIcon,
  ShippingContainerIcon,
  TrashIcon,
  TruckIcon,
  XIcon,
} from "@phosphor-icons/react";
import type { QuoteListMode } from "@workspace/quotes";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { ButtonGroup } from "@workspace/ui/components/button-group";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@workspace/ui/components/command";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@workspace/ui/components/context-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs";
import { cn } from "@workspace/ui/lib/utils";
import { useEffect, useMemo, useState, type ReactNode } from "react";

import { laneTabLabel, type LaneDraftValues } from "@/lib/quote-form-schema";

type LaneTabsProps = {
  lanes: LaneDraftValues[];
  selectedKey: string;
  disabled?: boolean;
  onSelectLane: (key: string) => void;
  onAddLane: () => void;
  onRemoveLane: (key: string) => void;
  onCopyLane: (key: string) => void;
  children: (lane: LaneDraftValues, index: number) => ReactNode;
};

function ModeIcon({ mode }: { mode: QuoteListMode }) {
  if (mode === "air") return <AirplaneIcon className="size-3.5" />;
  if (mode === "lcl") return <PackageIcon className="size-3.5" />;
  if (mode === "ftl" || mode === "ltl")
    return <TruckIcon className="size-3.5" />;
  return <ShippingContainerIcon className="size-3.5" />;
}

function modeLabel(mode: QuoteListMode): string {
  if (mode === "air") return "AIR";
  return mode.toUpperCase();
}

/** Search corpus for cmdk fuzzy filter: locations + vias + mode combos. */
function laneSearchKey(lane: LaneDraftValues): string {
  const mode = modeLabel(lane.primaryServiceType);
  const origin = lane.origin.trim();
  const destination = lane.destination.trim();
  const originVia = lane.originVia.trim();
  const destinationVia = lane.destinationVia.trim();
  const label = laneTabLabel(lane);

  return [
    lane.key,
    label,
    origin,
    destination,
    originVia,
    destinationVia,
    mode,
    lane.primaryServiceType,
    origin && destination ? `${origin} ${destination}` : "",
    origin && destination ? `${origin} to ${destination}` : "",
    origin && destination ? `${origin} ${mode} ${destination}` : "",
    origin ? `${origin} ${mode}` : "",
    destination ? `${destination} ${mode}` : "",
    originVia ? `${originVia} via` : "",
    destinationVia ? `${destinationVia} via` : "",
    !origin && !destination ? "new lane" : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export function LaneTabs({
  lanes,
  selectedKey,
  disabled = false,
  onSelectLane,
  onAddLane,
  onRemoveLane,
  onCopyLane,
  children,
}: LaneTabsProps) {
  const laneKeys = useMemo(() => lanes.map((lane) => lane.key), [lanes]);
  const fallbackKey = laneKeys[0] ?? "";
  const activeKey = laneKeys.includes(selectedKey) ? selectedKey : fallbackKey;

  const [openKeys, setOpenKeys] = useState<string[]>(() =>
    activeKey ? [activeKey] : [],
  );
  const [lanesPopoverOpen, setLanesPopoverOpen] = useState(false);

  useEffect(() => {
    setOpenKeys((prev) => {
      const surviving = prev.filter((key) => laneKeys.includes(key));
      if (activeKey && !surviving.includes(activeKey)) {
        return [...surviving, activeKey];
      }
      if (surviving.length === 0 && activeKey) return [activeKey];
      return surviving;
    });
  }, [activeKey, laneKeys]);

  const openLanes = useMemo(
    () =>
      openKeys
        .map((key) => lanes.find((lane) => lane.key === key))
        .filter((lane): lane is LaneDraftValues => Boolean(lane)),
    [lanes, openKeys],
  );

  function closeTab(key: string) {
    setOpenKeys((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((item) => item !== key);
      if (activeKey === key) {
        const index = prev.indexOf(key);
        const fallback = next[Math.min(index, next.length - 1)];
        if (fallback) onSelectLane(fallback);
      }
      return next;
    });
  }

  function toggleLane(key: string) {
    if (openKeys.includes(key)) {
      closeTab(key);
      return;
    }
    setOpenKeys((prev) => [...prev, key]);
    onSelectLane(key);
  }

  function handleAddLane() {
    onAddLane();
  }

  return (
    <Tabs
      value={activeKey}
      onValueChange={(value) => {
        if (typeof value === "string" && value) onSelectLane(value);
      }}
      className="gap-4"
    >
      <div className="flex items-center gap-1 pb-0 pb-0">
        <div className="min-w-0 flex-1 overflow-x-auto py-px">
          <TabsList className="!h-auto w-max flex-nowrap justify-start gap-1 bg-transparent p-0">
            {openLanes.map((lane) => {
              const label = laneTabLabel(lane);
              return (
                <ContextMenu key={lane.key}>
                  <ContextMenuTrigger
                    render={
                      <TabsTrigger
                        value={lane.key}
                        className={cn(
                          "group/tab !h-8 w-56 flex-none shrink-0 justify-between gap-3 border border-border bg-background px-2.5 text-muted-foreground shadow-none after:hidden data-active:border-foreground/40 data-active:bg-muted data-active:text-foreground data-active:shadow-none",
                        )}
                      />
                    }
                  >
                    <span className="flex min-w-0 items-center gap-1.5 text-left">
                      <span className="truncate">{label}</span>
                      <Badge
                        variant="secondary"
                        className="shrink-0 gap-1 px-1.5 text-[10px] font-medium"
                      >
                        <ModeIcon mode={lane.primaryServiceType} />
                        {modeLabel(lane.primaryServiceType)}
                      </Badge>
                    </span>
                    <span
                      role="button"
                      tabIndex={-1}
                      aria-label={`Close ${label}`}
                      aria-disabled={disabled || openLanes.length <= 1}
                      className={cn(
                        "inline-flex size-4 shrink-0 items-center justify-center text-muted-foreground opacity-60 transition-opacity hover:bg-muted hover:text-foreground hover:opacity-100",
                        (disabled || openLanes.length <= 1) &&
                          "pointer-events-none opacity-30",
                      )}
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        if (disabled || openLanes.length <= 1) return;
                        closeTab(lane.key);
                      }}
                      onKeyDown={(event) => {
                        if (event.key !== "Enter" && event.key !== " ") return;
                        event.preventDefault();
                        event.stopPropagation();
                        if (disabled || openLanes.length <= 1) return;
                        closeTab(lane.key);
                      }}
                    >
                      <XIcon className="size-3" />
                    </span>
                  </ContextMenuTrigger>
                  <ContextMenuContent className="min-w-40">
                    <ContextMenuItem
                      disabled={disabled}
                      onClick={() => {
                        if (disabled) return;
                        onCopyLane(lane.key);
                      }}
                    >
                      <CopyIcon className="size-3.5" />
                      Duplicate
                    </ContextMenuItem>
                    <ContextMenuItem
                      disabled={disabled || lanes.length <= 1}
                      variant="destructive"
                      onClick={() => {
                        if (disabled || lanes.length <= 1) return;
                        onRemoveLane(lane.key);
                      }}
                    >
                      <TrashIcon className="size-3.5" />
                      Remove
                    </ContextMenuItem>
                  </ContextMenuContent>
                </ContextMenu>
              );
            })}
          </TabsList>
        </div>

        <ButtonGroup
          aria-label="Lane actions"
          className="mb-px shrink-0 self-end"
        >
          <Popover open={lanesPopoverOpen} onOpenChange={setLanesPopoverOpen}>
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="mb-px h-8 w-8 shrink-0 self-end px-0 text-muted-foreground"
                  aria-label="All lanes"
                />
              }
            >
              <ListIcon className="size-4" />
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="w-80 gap-0 overflow-hidden p-0"
            >
              <Command>
                <CommandInput placeholder="Search lanes by location or mode…" />
                <CommandList>
                  <CommandEmpty>No lanes match.</CommandEmpty>
                  <CommandGroup heading="All lanes">
                    {lanes.map((lane) => {
                      const label = laneTabLabel(lane);
                      const isOpen = openKeys.includes(lane.key);
                      const isActive = lane.key === activeKey;
                      return (
                        <CommandItem
                          key={lane.key}
                          value={laneSearchKey(lane)}
                          disabled={disabled}
                          className={cn(
                            "gap-3 [&>svg:last-child]:hidden",
                            isActive && "bg-muted",
                          )}
                          onSelect={() => toggleLane(lane.key)}
                        >
                          {isOpen ? (
                            <EyeIcon
                              className="size-3.5 shrink-0 text-muted-foreground"
                              aria-label="Open in tabs"
                            />
                          ) : (
                            <span className="size-3.5 shrink-0" aria-hidden />
                          )}
                          <span className="min-w-0 flex-1 truncate">
                            {label}
                          </span>
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="ghost"
                            disabled={disabled || lanes.length <= 1}
                            className="size-7 shrink-0 text-muted-foreground opacity-0 hover:text-destructive group-hover/command-item:opacity-100 focus-visible:opacity-100"
                            aria-label={`Delete ${label}`}
                            onPointerDown={(event) => {
                              event.preventDefault();
                              event.stopPropagation();
                            }}
                            onClick={(event) => {
                              event.preventDefault();
                              event.stopPropagation();
                              if (disabled || lanes.length <= 1) return;
                              onRemoveLane(lane.key);
                            }}
                          >
                            <TrashIcon className="size-3.5" />
                          </Button>
                          <Badge
                            variant="secondary"
                            className="shrink-0 gap-1 px-1.5 text-[10px] font-medium"
                          >
                            <ModeIcon mode={lane.primaryServiceType} />
                            {modeLabel(lane.primaryServiceType)}
                          </Badge>
                        </CommandItem>
                      );
                    })}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={disabled}
            className="h-8 gap-1.5 text-muted-foreground"
            onClick={handleAddLane}
          >
            <PlusIcon className="size-3.5" />
            Add lane
          </Button>
        </ButtonGroup>
      </div>

      {lanes.map((lane, index) => (
        <TabsContent key={lane.key} value={lane.key} className="mt-0">
          {children(lane, index)}
        </TabsContent>
      ))}
    </Tabs>
  );
}
