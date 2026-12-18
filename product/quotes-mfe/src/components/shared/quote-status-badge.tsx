import {
  formatQuoteStatusLabel,
  quoteStatusCapabilities,
  type QuoteStatusTone,
} from "@workspace/quotes"
import { Badge } from "@workspace/ui/components/badge"
import { cn } from "@workspace/ui/lib/utils"

const TONE_CLASS: Record<QuoteStatusTone, string> = {
  attention:
    "border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/10",
  neutral: "border-foreground/20 bg-muted text-foreground hover:bg-muted",
  active:
    "border-sky-500/40 bg-sky-500/10 text-sky-700 hover:bg-sky-500/10 dark:text-sky-300",
  success:
    "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300",
  danger:
    "border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/10",
  muted: "border-border bg-muted/60 text-muted-foreground hover:bg-muted/60",
}

export function QuoteStatusBadge({ status }: { status: string }) {
  const caps = quoteStatusCapabilities(status)
  const label = caps.label ?? formatQuoteStatusLabel(status)
  const toneClass = caps.tone ? TONE_CLASS[caps.tone] : undefined

  return (
    <Badge variant="outline" className={cn("font-medium", toneClass)}>
      {label}
    </Badge>
  )
}
