import { QUIET_ROW, quietFieldEvents } from "@workspace/ui/lib/quiet-field"
import { cn } from "@workspace/ui/lib/utils"

const QUIET_COMBOBOX =
  "[&_[data-slot=input-group-control]]:text-center [&_[data-slot=input-group-control]]:font-medium"

/** Shared quiet chrome for the route location and address pickers. */
export function quietComboboxShell(quiet: boolean, className?: string) {
  return {
    className: cn(className, quiet && QUIET_ROW, quiet && QUIET_COMBOBOX),
    ...(quiet ? quietFieldEvents : undefined),
  }
}
