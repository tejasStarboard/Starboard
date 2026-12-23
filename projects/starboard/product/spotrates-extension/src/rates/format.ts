export function formatRateDate(value: string | null): string {
  if (!value) {
    return "—"
  }

  const date = parseRateDate(value)
  if (!date) {
    return value
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date)
}

export function formatRateDateTime(value: string | null): string {
  if (!value) {
    return "—"
  }

  const date = parseRateDate(value)
  if (!date) {
    return value
  }

  const hasTime = /\d{1,2}:\d{2}/.test(value)
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(hasTime ? { hour: "2-digit", minute: "2-digit", hour12: false } : {}),
  }).format(date)
}

export function formatTransit(minutes: number | null): string {
  if (minutes === null || minutes < 0) {
    return "—"
  }

  const days = Math.floor(minutes / (24 * 60))
  const hours = Math.floor((minutes % (24 * 60)) / 60)
  if (days === 0) {
    return `${hours} hr`
  }
  if (hours === 0) {
    return `${days} ${days === 1 ? "day" : "days"}`
  }
  return `${days} ${days === 1 ? "day" : "days"} ${hours} hr`
}

export function formatAmount(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatMoney(amount: number, currency: string): string {
  return `${formatAmount(amount)} ${currency}`
}

function parseRateDate(value: string): Date | null {
  const normalized = value.includes("T") ? value : value.replace(" ", "T")
  const date = new Date(normalized)
  return Number.isNaN(date.getTime()) ? null : date
}
