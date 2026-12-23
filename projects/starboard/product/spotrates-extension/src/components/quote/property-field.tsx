import { Field, FieldLabel } from "@workspace/ui/components/field"
import { QUIET_FIELD, quietFieldEvents } from "@workspace/ui/lib/quiet-field"
import { cn } from "@workspace/ui/lib/utils"
import type { ReactNode } from "react"

/** Name on the left, input on the right, as in the quote's properties. */
export function PropertyField({
  id,
  icon,
  label,
  invalid,
  children,
}: {
  /** The input's id. */
  id: string
  icon: ReactNode
  label: string
  invalid?: boolean
  children: ReactNode
}) {
  return (
    <Field
      data-invalid={invalid || undefined}
      className="grid min-h-7 grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-2"
    >
      <FieldLabel
        htmlFor={id}
        className="items-center gap-1.5 text-xs font-normal text-muted-foreground group-data-[invalid=true]/field:text-destructive [&_svg]:size-3.5 [&_svg]:shrink-0"
      >
        {icon}
        {label}
      </FieldLabel>
      <div className={cn("min-w-0", QUIET_FIELD)} {...quietFieldEvents}>
        {children}
      </div>
    </Field>
  )
}
