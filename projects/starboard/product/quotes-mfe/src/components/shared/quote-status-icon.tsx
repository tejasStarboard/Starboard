import {
  CheckCircleIcon,
  CircleDashedIcon,
  CircleHalfIcon,
  CircleHalfTiltIcon,
  CircleIcon,
  WarningCircleIcon,
  XCircleIcon,
  type Icon,
} from "@phosphor-icons/react"
import {
  quoteStatusCapabilities,
  type QuoteStatus,
  type QuoteStatusTone,
} from "@workspace/quotes"
import { cn } from "@workspace/ui/lib/utils"

const TONE_CLASS: Record<QuoteStatusTone, string> = {
  attention: "text-destructive",
  neutral: "text-muted-foreground",
  active: "text-sky-600 dark:text-sky-400",
  success: "text-emerald-600 dark:text-emerald-400",
  danger: "text-destructive",
  muted: "text-muted-foreground",
}

const STATUS_ICON: Record<QuoteStatus, Icon> = {
  needs_attention: WarningCircleIcon,
  draft: CircleDashedIcon,
  sourcing: CircleHalfIcon,
  ready_to_send: CircleHalfTiltIcon,
  sent: CircleIcon,
  won: CheckCircleIcon,
  loss: XCircleIcon,
  expired: CircleDashedIcon,
}

const STATUS_WEIGHT: Partial<Record<QuoteStatus, "regular" | "fill" | "bold">> =
  {
    won: "fill",
    loss: "fill",
    needs_attention: "fill",
    sent: "bold",
  }

type QuoteStatusIconProps = {
  status: string
  className?: string
  weight?: "thin" | "light" | "regular" | "bold" | "fill" | "duotone"
}

export function QuoteStatusIcon({
  status,
  className,
  weight,
}: QuoteStatusIconProps) {
  const caps = quoteStatusCapabilities(status)
  const known = caps.known ? (status as QuoteStatus) : null
  const IconComponent = known ? STATUS_ICON[known] : CircleDashedIcon
  const toneClass = caps.tone ? TONE_CLASS[caps.tone] : TONE_CLASS.muted
  const resolvedWeight =
    weight ?? (known ? STATUS_WEIGHT[known] : undefined) ?? "regular"

  return (
    <IconComponent
      weight={resolvedWeight}
      aria-hidden
      className={cn("size-4 shrink-0", toneClass, className)}
    />
  )
}
