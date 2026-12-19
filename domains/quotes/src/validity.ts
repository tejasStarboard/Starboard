/** Minimum calendar-day span between validFrom and validTo (inclusive distance). */
export const QUOTE_VALIDITY_MIN_DAYS = 5

export type QuoteValidityPeriod = {
  validFrom: Date
  validTo: Date
}

function calendarDate(year: number, monthIndex: number, day: number): Date {
  return new Date(year, monthIndex, day)
}

function calendarDaysBetween(from: Date, to: Date): number {
  const start = calendarDate(
    from.getFullYear(),
    from.getMonth(),
    from.getDate()
  )
  const end = calendarDate(to.getFullYear(), to.getMonth(), to.getDate())
  return Math.round((end.getTime() - start.getTime()) / 86_400_000)
}

/**
 * Default quote validity: today → next mid-month (15) or month-end,
 * whichever is earliest with at least {@link QUOTE_VALIDITY_MIN_DAYS} days span.
 *
 * Examples (same month):
 * - 8th → 15th (7 days)
 * - 11th → month-end (15th is only 4 days away)
 */
export function defaultQuoteValidityPeriod(
  now: Date = new Date()
): QuoteValidityPeriod {
  const validFrom = calendarDate(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  )

  let year = validFrom.getFullYear()
  let month = validFrom.getMonth()

  for (let step = 0; step < 6; step++) {
    const lastDay = calendarDate(year, month + 1, 0).getDate()
    for (const day of [15, lastDay]) {
      if (day > lastDay) continue
      const validTo = calendarDate(year, month, day)
      if (calendarDaysBetween(validFrom, validTo) >= QUOTE_VALIDITY_MIN_DAYS) {
        return { validFrom, validTo }
      }
    }
    month += 1
    if (month > 11) {
      month = 0
      year += 1
    }
  }

  // Unreachable for normal calendars; keep a safe fallback.
  return {
    validFrom,
    validTo: calendarDate(
      validFrom.getFullYear(),
      validFrom.getMonth(),
      validFrom.getDate() + 15
    ),
  }
}
