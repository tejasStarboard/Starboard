import { CaretDownIcon } from "@phosphor-icons/react"
import {
  Collapsible,
  CollapsibleTrigger,
} from "@workspace/ui/components/collapsible"
import type { ReactNode } from "react"

import type { FreightMode } from "@/carriers/modes"
import { ModeField } from "@/components/quote/mode-field"
import { QuoteHeading } from "@/components/quote/quote-heading"
import type { QuoteFormValues } from "@/quote/quote-form-schema"

type QuoteFormPanelProps = {
  open: boolean
  mode: FreightMode
  /** The FCL form's values, which head the panel once the route is in. */
  values: QuoteFormValues
  onOpenChange: (open: boolean) => void
  onModeChange: (mode: FreightMode) => void
  /** The form for the chosen mode. */
  children: ReactNode
}

export function QuoteFormPanel({
  open,
  mode,
  values,
  onOpenChange,
  onModeChange,
  children,
}: QuoteFormPanelProps) {
  const filled = mode === "fcl" && values.origin && values.destination

  return (
    <Collapsible
      open={open}
      onOpenChange={onOpenChange}
      className="border border-border"
    >
      <CollapsibleTrigger className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-muted/50 focus-visible:ring-1 focus-visible:ring-ring/50 focus-visible:outline-none">
        <span className="min-w-0 flex-1">
          {filled ? (
            <QuoteHeading values={values} />
          ) : (
            <>
              <span className="block truncate font-medium">Quote</span>
              <span className="block truncate text-xs text-muted-foreground">
                {mode === "fcl" ? "Route and equipments" : "Route and cargo"}
              </span>
            </>
          )}
        </span>
        <CaretDownIcon
          className={`size-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
        />
      </CollapsibleTrigger>
      <div hidden={!open} className="border-t border-border px-3 py-2">
        <div className="flex flex-col gap-0.5">
          <ModeField mode={mode} onModeChange={onModeChange} />
          {children}
        </div>
      </div>
    </Collapsible>
  )
}
