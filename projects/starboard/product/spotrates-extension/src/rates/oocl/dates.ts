export function parseOoclStamp(value: string | null): string | null {
  if (!value) {
    return null
  }

  const digits = value.replace(/\D/g, "")
  if (digits.length < 8) {
    return value
  }

  const year = digits.slice(0, 4)
  const month = digits.slice(4, 6)
  const day = digits.slice(6, 8)
  if (digits.length < 12) {
    return `${year}-${month}-${day}`
  }

  const hour = digits.slice(8, 10)
  const minute = digits.slice(10, 12)
  return `${year}-${month}-${day} ${hour}:${minute}`
}

export function ooclDayBounds(value: string | null): {
  from: string
  to: string
} | null {
  const stamp = parseOoclStamp(value)
  if (!stamp) {
    return null
  }
  const day = stamp.slice(0, 10).replaceAll("-", "")
  return {
    from: `${day}000000.000`,
    to: `${day}235959.000`,
  }
}
