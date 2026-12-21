export function formatBrowseDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })
}

export function packKindLabel(packKind: "quote" | "booking") {
  return packKind === "booking" ? "Booking" : "Quote"
}

export function packFilterLabel(pack: "all" | "quote" | "booking") {
  if (pack === "booking") return "Bookings"
  if (pack === "quote") return "Quotes"
  return "All packs"
}
