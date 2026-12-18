import {
  formatQuoteStatusLabel,
  QUOTE_STATUS_LABELS,
  QUOTE_STATUSES,
  quoteStatusCapabilities,
  type QuoteStatus,
} from "@workspace/quotes"
import { Button } from "@workspace/ui/components/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@workspace/ui/components/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import { cn } from "@workspace/ui/lib/utils"
import { useMemo, useState } from "react"

import { QuoteStatusIcon } from "@/components/shared/quote-status-icon"

type QuoteStatusSelectProps = {
  status: string
  disabled?: boolean
  /** `icon` = Linear status glyph; `field` = icon + label for property rows. */
  variant?: "icon" | "field"
  onStatusChange: (status: QuoteStatus) => void | Promise<void>
}

export function QuoteStatusSelect({
  status,
  disabled = false,
  variant = "icon",
  onStatusChange,
}: QuoteStatusSelectProps) {
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const caps = quoteStatusCapabilities(status)
  const label = caps.label ?? formatQuoteStatusLabel(status)

  const items = useMemo(
    () =>
      QUOTE_STATUSES.map((option, index) => ({
        value: option,
        label: QUOTE_STATUS_LABELS[option],
        shortcut: index < 9 ? String(index + 1) : undefined,
      })),
    []
  )

  function selectStatus(next: QuoteStatus) {
    if (next === status) {
      setOpen(false)
      return
    }
    setPending(true)
    setOpen(false)
    void Promise.resolve(onStatusChange(next)).finally(() => setPending(false))
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        disabled={disabled || pending}
        render={
          <Button
            type="button"
            variant="ghost"
            size={variant === "icon" ? "icon-xs" : "sm"}
            className={cn(
              "shrink-0 text-foreground",
              variant === "icon" && "size-6",
              variant === "field" &&
                "h-7 justify-end gap-1.5 px-1.5 font-medium shadow-none"
            )}
            aria-label={`Status: ${label}`}
          />
        }
      >
        {variant === "icon" ? <QuoteStatusIcon status={status} /> : null}
        {variant === "field" ? (
          <span className="truncate">{label}</span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={4}
        className="w-64 gap-0 overflow-hidden rounded-md p-0"
      >
        <Command>
          <CommandInput placeholder="Change status..." />
          <CommandList>
            <CommandEmpty>No status found.</CommandEmpty>
            <CommandGroup>
              {items.map((option) => {
                const selected = option.value === status
                return (
                  <CommandItem
                    key={option.value}
                    value={`${option.label} ${option.value}`}
                    data-checked={selected || undefined}
                    disabled={pending}
                    onSelect={() => selectStatus(option.value)}
                  >
                    <QuoteStatusIcon status={option.value} />
                    <span className="flex-1 truncate">{option.label}</span>
                    {option.shortcut ? (
                      <CommandShortcut>{option.shortcut}</CommandShortcut>
                    ) : null}
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
