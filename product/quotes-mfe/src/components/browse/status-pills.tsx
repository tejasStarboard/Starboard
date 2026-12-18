import {
  FINAL_QUOTE_STATUSES,
  PENDING_QUOTE_STATUSES,
  QUOTE_STATUS_LABELS,
  QUOTE_STATUS_TONES,
  type QuoteStatus,
  type QuoteStatusTone,
} from "@workspace/quotes"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Toggle } from "@workspace/ui/components/toggle"
import { cn } from "@workspace/ui/lib/utils"

const TONE_CLASS: Record<QuoteStatusTone, string> = {
  attention:
    "border-destructive/50 text-destructive data-[state=on]:bg-destructive/10",
  neutral: "border-foreground/25 text-foreground data-[state=on]:bg-muted",
  active:
    "border-sky-500/50 text-sky-700 data-[state=on]:bg-sky-500/10 dark:text-sky-300",
  success:
    "border-emerald-500/50 text-emerald-700 data-[state=on]:bg-emerald-500/10 dark:text-emerald-300",
  danger:
    "border-destructive/50 text-destructive data-[state=on]:bg-destructive/10",
  muted: "border-border text-muted-foreground data-[state=on]:bg-muted/60",
}

type StatusPillsProps = {
  selected: string[]
  counts: Record<string, number>
  onToggle: (status: QuoteStatus) => void
}

function StatusGroup({
  title,
  statuses,
  selected,
  counts,
  onToggle,
}: {
  title: string
  statuses: readonly QuoteStatus[]
  selected: Set<string>
  counts: Record<string, number>
  onToggle: (status: QuoteStatus) => void
}) {
  return (
    <Card size="sm" className="min-w-0 flex-1 gap-2">
      <CardHeader className="pb-0">
        <CardTitle className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {statuses.map((status) => {
          const active = selected.has(status)
          const tone = QUOTE_STATUS_TONES[status]
          return (
            <Toggle
              key={status}
              pressed={active}
              onPressedChange={() => onToggle(status)}
              variant="outline"
              className={cn(
                "h-8 gap-2 rounded-full bg-background px-3",
                TONE_CLASS[tone],
                active && "ring-1 ring-current/20"
              )}
            >
              <span>{QUOTE_STATUS_LABELS[status]}</span>
              <span className="tabular-nums opacity-80">
                {counts[status] ?? 0}
              </span>
            </Toggle>
          )
        })}
      </CardContent>
    </Card>
  )
}

export function StatusPills({ selected, counts, onToggle }: StatusPillsProps) {
  const selectedSet = new Set(selected)
  return (
    <div className="flex flex-col gap-3 lg:flex-row">
      <StatusGroup
        title="Pending"
        statuses={PENDING_QUOTE_STATUSES}
        selected={selectedSet}
        counts={counts}
        onToggle={onToggle}
      />
      <StatusGroup
        title="Final status"
        statuses={FINAL_QUOTE_STATUSES}
        selected={selectedSet}
        counts={counts}
        onToggle={onToggle}
      />
    </div>
  )
}
