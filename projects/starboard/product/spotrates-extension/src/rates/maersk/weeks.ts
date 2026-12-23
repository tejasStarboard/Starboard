/** Maersk rejects a later start week, so it only sees about six weeks ahead. */
export const LAST_START_WEEK = 4
const WEEKS_PER_BATCH = 2
const DAY_MS = 24 * 60 * 60 * 1000

/** The batch that holds the departure date, or the last one Maersk has. */
export function maerskStartWeek(etd: string, now = new Date()): number {
  const [year = 0, month = 1, day = 1] = etd.split("-").map(Number)
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const days = Math.max(0, (Date.UTC(year, month - 1, day) - today) / DAY_MS)
  const batch = Math.floor(days / (WEEKS_PER_BATCH * 7))
  return Math.min(LAST_START_WEEK, batch * WEEKS_PER_BATCH)
}
