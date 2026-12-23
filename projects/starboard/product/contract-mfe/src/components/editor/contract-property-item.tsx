import { FieldLabel } from "@workspace/ui/components/field"
import { Label } from "@workspace/ui/components/label"
import { QUIET_FIELD, quietFieldEvents } from "@workspace/ui/lib/quiet-field"
import { cn } from "@workspace/ui/lib/utils"
import type { ReactNode } from "react"

export function ContractPropertyItem({
  icon,
  label,
  htmlFor,
  children,
  className,
}: {
  icon: ReactNode
  label: string
  htmlFor?: string
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "grid min-h-7 grid-cols-[minmax(7.75rem,0.95fr)_minmax(0,1.15fr)] items-center gap-2 px-1",
        className
      )}
    >
      <FieldLabel htmlFor={htmlFor} className="min-w-0 text-muted-foreground">
        <span className="flex size-4 shrink-0 items-center justify-center [&_svg]:size-3.5">
          {icon}
        </span>
        <span className="text-xs leading-tight">{label}</span>
      </FieldLabel>
      <div
        className={cn("flex min-w-0 items-center justify-end", QUIET_FIELD)}
        {...quietFieldEvents}
      >
        {children}
      </div>
    </div>
  )
}

export function ContractPropertyGroup({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <Label className="px-1 pt-2 pb-1 font-semibold tracking-wide uppercase first:pt-0">
        {title}
      </Label>
      {children}
    </div>
  )
}
