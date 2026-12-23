import type { FocusEvent, MouseEvent } from "react"

/** A short control with no box, which shows itself on hover and focus. */
export const QUIET_CONTROL =
  "h-7 border-transparent bg-transparent shadow-none hover:bg-muted disabled:bg-transparent dark:bg-transparent dark:hover:bg-muted dark:disabled:bg-transparent"

/**
 * For a table or grid row. Inputs, comboboxes and selects inside it become
 * short, box-free values, aligned left under their column headings. Spread
 * `quietFieldEvents` on the same element.
 */
export const QUIET_ROW = [
  // Text, number and date inputs.
  "[&_[data-slot=input]]:h-7 [&_[data-slot=input]]:border-transparent [&_[data-slot=input]]:bg-transparent [&_[data-slot=input]]:px-2 [&_[data-slot=input]]:text-xs [&_[data-slot=input]]:text-ellipsis [&_[data-slot=input]]:shadow-none",
  "[&_[data-slot=input]:hover]:bg-muted [&_[data-slot=input]:disabled]:bg-transparent! [&_[data-slot=input]:focus-visible]:border-ring [&_[data-slot=input][aria-invalid=true]]:border-destructive dark:[&_[data-slot=input]]:bg-transparent dark:[&_[data-slot=input]:hover]:bg-muted",
  "[&_input[type=number]]:[appearance:textfield] [&_input::-webkit-inner-spin-button]:appearance-none [&_input::-webkit-calendar-picker-indicator]:hidden",
  // Comboboxes, without their arrow and clear buttons.
  "[&_[data-slot=input-group]]:h-7 [&_[data-slot=input-group]]:w-full [&_[data-slot=input-group]]:border-transparent [&_[data-slot=input-group]]:bg-transparent [&_[data-slot=input-group]:hover]:bg-muted [&_[data-slot=input-group]:has(:disabled)]:bg-transparent! dark:[&_[data-slot=input-group]]:bg-transparent dark:[&_[data-slot=input-group]:hover]:bg-muted",
  "[&_[data-slot=input-group-addon]]:hidden [&_[data-slot=input-group-control]]:px-2! [&_[data-slot=input-group-control]]:text-ellipsis",
  // Comboboxes that hold several choices.
  "[&_[data-slot=combobox-chips]]:min-h-7 [&_[data-slot=combobox-chips]]:border-transparent [&_[data-slot=combobox-chips]]:bg-transparent [&_[data-slot=combobox-chips]:hover]:bg-muted dark:[&_[data-slot=combobox-chips]]:bg-transparent dark:[&_[data-slot=combobox-chips]:hover]:bg-muted",
  // Selects.
  "[&_[data-slot=select-trigger]]:h-7! [&_[data-slot=select-trigger]]:w-full [&_[data-slot=select-trigger]]:border-transparent [&_[data-slot=select-trigger]]:bg-transparent [&_[data-slot=select-trigger]]:px-2 [&_[data-slot=select-trigger]]:shadow-none [&_[data-slot=select-trigger]>svg]:hidden",
  "[&_[data-slot=select-trigger]:hover]:bg-muted [&_[data-slot=select-trigger]:focus-visible]:border-ring [&_[data-slot=select-trigger][aria-invalid=true]]:border-destructive dark:[&_[data-slot=select-trigger]]:bg-transparent dark:[&_[data-slot=select-trigger]:hover]:bg-muted",
].join(" ")

/** `QUIET_ROW` for the value side of a name and value row, aligned right. */
export const QUIET_FIELD = [
  QUIET_ROW,
  "[&_[data-slot=input]]:text-right [&_[data-slot=input-group-control]]:text-right [&_input::-webkit-datetime-edit]:flex [&_input::-webkit-datetime-edit]:justify-end",
  "[&_[data-slot=select-trigger]]:justify-end [&_[data-slot=select-value]]:justify-end",
  // Plain values and buttons line up with the inputs.
  "[&>a]:px-2 [&>button]:px-2 [&>span]:px-2",
].join(" ")

export const quietFieldEvents = {
  /** Typing then replaces what the field already holds. */
  onFocus(event: FocusEvent) {
    const field = event.target
    if (field instanceof HTMLInputElement && !field.readOnly) field.select()
  },
  /** A date has no calendar icon here, so a click on it opens the calendar. */
  onClick(event: MouseEvent) {
    const field = event.target
    if (
      field instanceof HTMLInputElement &&
      field.type === "date" &&
      !field.disabled &&
      !field.readOnly
    ) {
      field.showPicker()
    }
  },
}
