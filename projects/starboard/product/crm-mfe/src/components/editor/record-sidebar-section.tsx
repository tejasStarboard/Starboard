import { CaretDownIcon } from "@phosphor-icons/react"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/collapsible"
import { QUIET_FIELD, quietFieldEvents } from "@workspace/ui/lib/quiet-field"
import { cn } from "@workspace/ui/lib/utils"

export function SidebarSection({
  title,
  open,
  onOpenChange,
  grow = true,
  children,
}: {
  title: string
  open: boolean
  onOpenChange: (open: boolean) => void
  grow?: boolean
  children: React.ReactNode
}) {
  return (
    <Collapsible
      open={open}
      onOpenChange={onOpenChange}
      className={cn(
        "flex min-h-0 flex-col border-b border-border/80 last:border-b-0",
        open && grow && "flex-1",
        (!open || !grow) && "shrink-0"
      )}
    >
      <CollapsibleTrigger className="group flex h-7 w-full shrink-0 items-center gap-1 bg-muted/40 px-2 text-left hover:bg-muted/70">
        <CaretDownIcon
          className={cn(
            "size-3 shrink-0 text-muted-foreground transition-transform",
            !open && "-rotate-90"
          )}
        />
        <span className="truncate text-xs font-semibold tracking-wide text-foreground uppercase">
          {title}
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent
        className={cn(
          "flex min-h-0 flex-col overflow-hidden",
          open && grow && "flex-1"
        )}
      >
        <div
          className={cn(
            "min-h-0 px-3 py-2",
            grow ? "flex-1 overflow-y-auto" : "overflow-y-auto"
          )}
        >
          {children}
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

export function PropertyItem({
  icon,
  label,
  children,
  className,
}: {
  icon: React.ReactNode
  label: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "grid min-h-7 grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] items-center gap-2 px-1",
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
        <span className="flex size-4 shrink-0 items-center justify-center [&_svg]:size-3.5">
          {icon}
        </span>
        <span className="truncate text-xs">{label}</span>
      </div>
      <div
        className={cn("flex min-w-0 items-center justify-end", QUIET_FIELD)}
        {...quietFieldEvents}
      >
        {children}
      </div>
    </div>
  )
}
