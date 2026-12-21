export function formatBrowseDate(value: string | null) {
  if (!value) return ""
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

export function formatValidity(from: string | null, to: string | null) {
  const start = formatBrowseDate(from)
  const end = formatBrowseDate(to)
  if (start && end) return `${start} – ${end}`
  if (start) return `From ${start}`
  if (end) return `Until ${end}`
  return "No expiry"
}

export function modeLabel(mode: string) {
  return mode.toUpperCase()
}

export function dateInput(value: string | null) {
  return value ? value.slice(0, 10) : ""
}

export function titleCase(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}
