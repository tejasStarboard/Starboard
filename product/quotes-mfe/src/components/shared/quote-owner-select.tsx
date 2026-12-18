import { CircleDashedIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@workspace/ui/components/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import { cn } from "@workspace/ui/lib/utils"
import { useMemo, useState } from "react"

import { QuoteOwnerAvatar } from "@/components/shared/quote-owner-avatar"

export type QuoteOwnerOption = {
  id: string
  name: string
  email?: string
}

type QuoteOwnerSelectProps = {
  ownerUserId: string | null
  ownerName?: string | null
  owners: QuoteOwnerOption[]
  disabled?: boolean
  /** `icon` = avatar only; `field` = avatar + name for property rows. */
  variant?: "icon" | "field"
  onOwnerChange: (ownerUserId: string | null) => void | Promise<void>
}

function ownerName(owner: QuoteOwnerOption): string {
  return owner.name.trim() || owner.id
}

export function QuoteOwnerSelect({
  ownerUserId,
  ownerName: currentOwnerName,
  owners,
  disabled = false,
  variant = "icon",
  onOwnerChange,
}: QuoteOwnerSelectProps) {
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)

  const options = useMemo(() => {
    const list = owners.map((owner) => ({
      value: owner.id,
      label: ownerName(owner),
      email: owner.email?.trim() || undefined,
    }))
    if (ownerUserId && !list.some((option) => option.value === ownerUserId)) {
      list.unshift({
        value: ownerUserId,
        label: currentOwnerName?.trim() || ownerUserId,
        email: undefined,
      })
    }
    return list
  }, [currentOwnerName, ownerUserId, owners])

  const selectedName =
    options.find((option) => option.value === ownerUserId)?.label ??
    currentOwnerName?.trim() ??
    null

  function selectOwner(next: string | null) {
    if (next === ownerUserId || (next == null && ownerUserId == null)) {
      setOpen(false)
      return
    }
    setPending(true)
    setOpen(false)
    void Promise.resolve(onOwnerChange(next)).finally(() => setPending(false))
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
              "shrink-0",
              variant === "icon" && "size-6 rounded-full p-0",
              variant === "field" &&
                "h-7 justify-end gap-1.5 px-1 font-normal shadow-none"
            )}
            aria-label={
              selectedName ? `Owner: ${selectedName}` : "Assign owner"
            }
          />
        }
      >
        {ownerUserId || selectedName ? (
          <QuoteOwnerAvatar
            name={selectedName}
            size="sm"
            className="size-5"
          />
        ) : (
          <CircleDashedIcon
            className="size-4 text-muted-foreground"
            aria-hidden
          />
        )}
        {variant === "field" ? (
          <span className="truncate text-muted-foreground">
            {selectedName ?? "No owner"}
          </span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={4}
        className="w-64 gap-0 overflow-hidden rounded-md p-0"
      >
        <Command>
          <CommandInput placeholder="Assign to..." />
          <CommandList>
            <CommandEmpty>No people found.</CommandEmpty>
            <CommandGroup heading="Owner">
              <CommandItem
                value="no owner unassigned"
                data-checked={ownerUserId == null || undefined}
                disabled={pending}
                onSelect={() => selectOwner(null)}
              >
                <CircleDashedIcon className="size-4 text-muted-foreground" />
                <span className="flex-1 truncate">No owner</span>
              </CommandItem>
              {options.map((option) => {
                const selected = option.value === ownerUserId
                return (
                  <CommandItem
                    key={option.value}
                    value={`${option.label} ${option.email ?? ""} ${option.value}`}
                    data-checked={selected || undefined}
                    disabled={pending}
                    onSelect={() => selectOwner(option.value)}
                  >
                    <QuoteOwnerAvatar
                      name={option.label}
                      size="sm"
                      className="size-5"
                    />
                    <span className="min-w-0 flex-1 truncate">
                      {option.label}
                      {option.email ? (
                        <span className="ml-1 text-muted-foreground">
                          {option.email}
                        </span>
                      ) : null}
                    </span>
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
