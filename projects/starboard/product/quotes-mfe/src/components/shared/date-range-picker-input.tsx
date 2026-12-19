import DateRangePicker, {
  type Options as DateRangePickerOptions,
  type PickerDate,
} from "daterangepicker"
import "daterangepicker/daterangepicker.css"
import { cn } from "@workspace/ui/lib/utils"
import { useEffect, useRef } from "react"

export type DateRangeValue = {
  startDate: string
  endDate: string
}

type DateRangePickerInputProps = {
  startDate: string
  endDate: string
  onRangeChange: (range: DateRangeValue) => void
  placeholder?: string
  disabled?: boolean
  className?: string
  "aria-label"?: string
  opens?: "left" | "center" | "right"
  /** Compact transparent control for the properties rail. */
  variant?: "default" | "ghost"
}

function toYmd(date: PickerDate): string {
  return date.format("YYYY-MM-DD")
}

function hasRange(startDate: string, endDate: string): boolean {
  return Boolean(startDate && endDate)
}

/**
 * Hosts jquery `daterangepicker`, which must bind to a native HTMLInputElement.
 * Styled to match `@workspace/ui` Input; do not swap for the Input component.
 */
export function DateRangePickerInput({
  startDate,
  endDate,
  onRangeChange,
  placeholder = "Select date range",
  disabled = false,
  className,
  "aria-label": ariaLabel,
  opens = "left",
  variant = "default",
}: DateRangePickerInputProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const onRangeChangeRef = useRef(onRangeChange)
  onRangeChangeRef.current = onRangeChange

  useEffect(() => {
    const input = inputRef.current
    if (!input) return

    const options: DateRangePickerOptions = {
      autoApply: true,
      autoUpdateInput: hasRange(startDate, endDate),
      opens,
      drops: "auto",
      locale: {
        format: "DD MMM YYYY",
        separator: " → ",
        cancelLabel: "Clear",
      },
      ...(hasRange(startDate, endDate) ? { startDate, endDate } : {}),
    }

    const picker = new DateRangePicker(input, options, (start, end) => {
      onRangeChangeRef.current({
        startDate: toYmd(start),
        endDate: toYmd(end),
      })
    })

    if (!hasRange(startDate, endDate)) {
      input.value = ""
    }

    const handleCancel = () => {
      input.value = ""
      onRangeChangeRef.current({ startDate: "", endDate: "" })
    }
    input.addEventListener("cancel.daterangepicker", handleCancel)

    return () => {
      input.removeEventListener("cancel.daterangepicker", handleCancel)
      picker.remove()
    }
  }, [opens])

  useEffect(() => {
    const input = inputRef.current
    if (!input) return
    const picker = DateRangePicker.getInstance(input)
    if (!picker) return

    if (hasRange(startDate, endDate)) {
      picker.setStartDate(startDate)
      picker.setEndDate(endDate)
      input.value = `${picker.startDate.format("DD MMM YYYY")} → ${picker.endDate?.format("DD MMM YYYY") ?? ""}`
      return
    }

    input.value = ""
  }, [endDate, startDate])

  useEffect(() => {
    const input = inputRef.current
    if (!input) return
    input.disabled = disabled
  }, [disabled])

  return (
    <input
      ref={inputRef}
      type="text"
      readOnly
      disabled={disabled}
      placeholder={placeholder}
      aria-label={ariaLabel}
      data-slot="input"
      className={cn(
        "h-8 w-full min-w-0 rounded-none border border-input bg-transparent px-2.5 py-1 text-xs transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 dark:bg-input/30",
        variant === "ghost" &&
          "h-7 border-transparent px-1.5 text-right shadow-none hover:bg-muted/50 focus-visible:bg-muted/50 dark:bg-transparent",
        className
      )}
    />
  )
}
