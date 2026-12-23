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
  id?: string
  placeholder?: string
  disabled?: boolean
  className?: string
  "aria-label"?: string
  opens?: "left" | "center" | "right"
  /** Compact transparent control for the properties rail. */
  variant?: "default" | "ghost"
  /** Adds Clear and Apply buttons, for a period that may be left empty. */
  clearable?: boolean
}

const DAY = "DD MMM YYYY"

const BUTTON = "ml-2 px-2 py-1 text-xs font-medium"

function toYmd(date: PickerDate): string {
  return date.format("YYYY-MM-DD")
}

/**
 * Hosts `daterangepicker`, which must bind to a native HTMLInputElement.
 * Styled to match `@workspace/ui` Input; do not swap for the Input component.
 */
export function DateRangePickerInput({
  startDate,
  endDate,
  onRangeChange,
  id,
  placeholder = "Select date range",
  disabled = false,
  className,
  "aria-label": ariaLabel,
  opens = "left",
  variant = "default",
  clearable = false,
}: DateRangePickerInputProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const onRangeChangeRef = useRef(onRangeChange)
  onRangeChangeRef.current = onRangeChange

  useEffect(() => {
    const input = inputRef.current
    if (!input) return

    // A dialog closes on a click outside it, so the calendar goes inside.
    const dialog = input.closest<HTMLElement>('[role="dialog"]')
    const options: DateRangePickerOptions = {
      autoApply: !clearable,
      autoUpdateInput: false,
      opens,
      drops: "auto",
      locale: {
        format: DAY,
        separator: " → ",
        cancelLabel: "Clear",
      },
      buttonClasses: BUTTON,
      applyButtonClasses: "bg-primary text-primary-foreground",
      cancelButtonClasses: "border border-input",
      ...(dialog ? { parentEl: dialog } : {}),
    }

    const picker = new DateRangePicker(input, options, (start, end) => {
      onRangeChangeRef.current({
        startDate: toYmd(start),
        endDate: toYmd(end),
      })
    })

    const handleCancel = () => {
      input.value = ""
      onRangeChangeRef.current({ startDate: "", endDate: "" })
    }
    input.addEventListener("cancel.daterangepicker", handleCancel)

    return () => {
      input.removeEventListener("cancel.daterangepicker", handleCancel)
      picker.remove()
    }
  }, [opens, clearable])

  useEffect(() => {
    const input = inputRef.current
    if (!input) return
    const picker = DateRangePicker.getInstance(input)
    if (!picker) return

    const first = startDate || endDate
    if (!first) {
      input.value = ""
      return
    }
    picker.setStartDate(first)
    picker.setEndDate(endDate || first)
    const from = picker.startDate.format(DAY)
    // A record may have only one end of the period.
    if (!endDate) input.value = `From ${from}`
    else if (!startDate) input.value = `Until ${from}`
    else input.value = `${from} → ${picker.endDate?.format(DAY) ?? ""}`
  }, [endDate, startDate, opens, clearable])

  useEffect(() => {
    const input = inputRef.current
    if (!input) return
    input.disabled = disabled
  }, [disabled])

  return (
    <input
      ref={inputRef}
      id={id}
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
