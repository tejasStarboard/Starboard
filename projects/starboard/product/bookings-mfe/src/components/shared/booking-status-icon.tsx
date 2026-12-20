import {
  CheckCircleIcon,
  CircleDashedIcon,
  XCircleIcon,
  type Icon,
} from "@phosphor-icons/react"
import { isBookingStatus, type BookingStatus } from "@workspace/bookings"
import { cn } from "@workspace/ui/lib/utils"

const TONE_CLASS: Record<BookingStatus, string> = {
  requested: "text-sky-600 dark:text-sky-400",
  confirmed: "text-emerald-600 dark:text-emerald-400",
  cancelled: "text-destructive",
}

const STATUS_ICON: Record<BookingStatus, Icon> = {
  requested: CircleDashedIcon,
  confirmed: CheckCircleIcon,
  cancelled: XCircleIcon,
}

const STATUS_WEIGHT: Record<BookingStatus, "regular" | "fill"> = {
  requested: "regular",
  confirmed: "fill",
  cancelled: "fill",
}

export function BookingStatusIcon({
  status,
  className,
}: {
  status: string
  className?: string
}) {
  const known = isBookingStatus(status) ? status : null
  const IconComponent = known ? STATUS_ICON[known] : CircleDashedIcon
  const toneClass = known ? TONE_CLASS[known] : "text-muted-foreground"
  const weight = known ? STATUS_WEIGHT[known] : "regular"

  return (
    <IconComponent
      weight={weight}
      aria-hidden
      className={cn("size-4 shrink-0", toneClass, className)}
    />
  )
}
