import type { Icon } from "@phosphor-icons/react"
import { CaretDownIcon, XIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import type { MouseEvent as ReactMouseEvent } from "react"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { Label } from "@workspace/ui/components/label"
import { cn } from "@workspace/ui/lib/utils"

export type MultiSelectOption<T extends string = string> = {
  value: T
  label: string
}

type MultiSelectFilterProps<T extends string> = {
  label: string
  icon?: Icon
  options: MultiSelectOption<T>[]
  value: T[]
  onValueChange: (value: T[]) => void
  emptyLabel?: string
  disabled?: boolean
  /** `icon` = square icon trigger; `field` = full-width select-style trigger. */
  trigger?: "icon" | "field"
  showLabel?: boolean
}

export function MultiSelectFilter<T extends string>({
  label,
  icon: IconComponent,
  options,
  value,
  onValueChange,
  emptyLabel = "All",
  disabled = false,
  trigger = "field",
  showLabel = true,
}: MultiSelectFilterProps<T>) {
  const selected = new Set(value)
  const count = value.length
  const selectedOptions = value.map(
    (item) =>
      options.find((option) => option.value === item) ?? {
        value: item,
        label: item,
      }
  )

  function toggle(nextValue: T, checked: boolean) {
    if (checked) {
      onValueChange([...value, nextValue])
      return
    }
    onValueChange(value.filter((item) => item !== nextValue))
  }

  function remove(nextValue: T, event: ReactMouseEvent) {
    event.preventDefault()
    event.stopPropagation()
    onValueChange(value.filter((item) => item !== nextValue))
  }

  const menu = (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={disabled}
        render={
          trigger === "icon" ? (
            <Button
              type="button"
              variant="outline"
              size="icon"
              className={cn(
                "relative size-9",
                count > 0 && "border-primary text-primary"
              )}
              aria-label={count > 0 ? `${label}: ${count} selected` : label}
            />
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className={cn(
                "w-full justify-between gap-2 px-2.5 text-xs font-normal",
                count > 0 ? "h-auto min-h-8 py-1" : "h-8 py-0"
              )}
              aria-label={label}
            />
          )
        }
      >
        {trigger === "icon" ? (
          <>
            {IconComponent ? <IconComponent className="size-4" /> : null}
            {count > 0 ? (
              <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-medium text-primary-foreground">
                {count > 9 ? "9+" : count}
              </span>
            ) : null}
          </>
        ) : (
          <>
            <span className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
              {IconComponent ? (
                <IconComponent className="size-4 shrink-0 text-muted-foreground" />
              ) : null}
              {count === 0 ? (
                <span className="truncate text-muted-foreground">
                  {emptyLabel}
                </span>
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
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{label}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {options.map((option) => (
            <DropdownMenuCheckboxItem
              key={option.value}
              checked={selected.has(option.value)}
              onCheckedChange={(checked) =>
                toggle(option.value, Boolean(checked))
              }
            >
              {option.label}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )

  if (!showLabel) return menu

  return (
    <div className="flex flex-col gap-1.5">
      <Label>{label}</Label>
      {menu}
    </div>
  )
}
