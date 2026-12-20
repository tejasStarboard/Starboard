import { CaretDownIcon, XIcon } from "@phosphor-icons/react"
import { LANE_MODE_OPTIONS } from "@workspace/quotes"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import type { MouseEvent as ReactMouseEvent } from "react"

export function BookingModeFilter({
  value,
  onValueChange,
}: {
  value: string[]
  onValueChange: (value: string[]) => void
}) {
  const selected = new Set(value)
  const selectedOptions = value.map(
    (item) =>
      LANE_MODE_OPTIONS.find((mode) => mode.value === item) ?? {
        value: item,
        label: item.toUpperCase(),
      }
  )

  function toggle(nextValue: string, checked: boolean) {
    if (checked) {
      onValueChange([...value, nextValue])
      return
    }
    onValueChange(value.filter((item) => item !== nextValue))
  }

  function remove(nextValue: string, event: ReactMouseEvent) {
    event.preventDefault()
    event.stopPropagation()
    onValueChange(value.filter((item) => item !== nextValue))
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="sm"
            className={
              value.length > 0
                ? "h-auto min-h-8 w-full justify-between gap-2 px-2.5 py-1 text-xs font-normal"
                : "h-8 w-full justify-between gap-2 px-2.5 py-0 text-xs font-normal"
            }
            aria-label="Mode"
          />
        }
      >
        <span className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
          {value.length === 0 ? (
            <span className="truncate text-muted-foreground">All modes</span>
          ) : (
            <span className="flex min-w-0 flex-wrap gap-1">
              {selectedOptions.map((option) => (
                <span
                  key={option.value}
                  className="inline-flex max-w-full items-center gap-1 rounded-md border bg-muted/60 px-1.5 py-0.5 text-xs font-medium text-foreground"
                >
                  <span className="truncate">{option.label}</span>
                  <span
                    role="button"
                    tabIndex={-1}
                    aria-label={`Remove ${option.label}`}
                    className="inline-flex size-3.5 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:bg-foreground/10 hover:text-foreground"
                    onClick={(event) => remove(option.value, event)}
                    onPointerDown={(event) => {
                      event.preventDefault()
                      event.stopPropagation()
                    }}
                  >
                    <XIcon className="size-2.5" weight="bold" />
                  </span>
                </span>
              ))}
            </span>
          )}
        </span>
        <CaretDownIcon className="size-3.5 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-44">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Mode</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {LANE_MODE_OPTIONS.map((mode) => (
            <DropdownMenuCheckboxItem
              key={mode.value}
              checked={selected.has(mode.value)}
              closeOnClick={false}
              onCheckedChange={(checked) =>
                toggle(mode.value, Boolean(checked))
              }
            >
              {mode.label}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
