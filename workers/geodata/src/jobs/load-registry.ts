/**
 * Load a UNECE / DataHub UN/LOCODE code-list.csv into geodata.registry_snapshot
 * and upsert matching product rows into geodata.locations + geodata.countries.
 *
 * Usage (from repo root; CSV lives under .tmp/, not in the worker package):
 *   pnpm --filter @workspace/geodata-worker job:load-registry -- ../../.tmp/geodata/data/code-list.csv --release 2025-1
 *
 * UNECE often blocks scripted downloads — place the CSV under `.tmp/geodata/data/`
 * first (github.com/datasets/un-locode data/code-list.csv is fine).
 */
import { readFileSync } from "node:fs"

import { createDrizzleDb } from "@workspace/db"
import { countries, locations, registrySnapshot } from "@workspace/db/schema/geodata"
import { toAsciiName } from "@workspace/geodata"
import { sql } from "drizzle-orm"
import postgres from "postgres"

type CodeRow = {
  Change?: string
  Country: string
  Location: string
  Name: string
  NameWoDiacritics?: string
  Subdivision?: string
  Status?: string
  Function?: string
  Date?: string
  IATA?: string
  Coordinates?: string
  Remarks?: string
}

function parseArgs(argv: string[]) {
  const path = argv.find((a) => !a.startsWith("--"))
  const releaseIdx = argv.indexOf("--release")
  const release =
    releaseIdx >= 0 ? argv[releaseIdx + 1] : process.env.UNLOCODE_RELEASE
  const dryRun = argv.includes("--dry-run")
  if (!path || !release) {
    console.error(
      "Usage: job:load-registry -- <code-list.csv> --release <id> [--dry-run]"
    )
    process.exit(2)
  }
  return { path, release, dryRun }
}

function parseCsv(text: string): CodeRow[] {
  const lines = text.split(/\r?\n/).filter((l) => l.length > 0)
  if (lines.length < 2) return []
  const headers = splitCsvLine(lines[0]!)
  const rows: CodeRow[] = []
  for (const line of lines.slice(1)) {
    const cols = splitCsvLine(line)
    const row: Record<string, string> = {}
    headers.forEach((h, i) => {
      row[h] = cols[i] ?? ""
    })
    rows.push(row as CodeRow)
  }
  return rows
}

function splitCsvLine(line: string): string[] {
  const out: string[] = []
  let cur = ""
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!
    if (ch === '"') {
      inQuotes = !inQuotes
      continue
    }
    if (ch === "," && !inQuotes) {
      out.push(cur)
      cur = ""
      continue
    }
    cur += ch
  }
  out.push(cur)
  return out
}

/** DDMM[N/S] DDDMM[W/E] → decimal degrees. */
export function parseCoordinates(
  raw: string | undefined
): { lat: number; lng: number } | null {
  if (!raw?.trim()) return null
  const m = raw
    .trim()
    .match(/^(\d{2})(\d{2})([NS])\s+(\d{3})(\d{2})([WE])$/i)
  if (!m) return null
  const lat =
    (Number(m[1]) + Number(m[2]) / 60) * (m[3]!.toUpperCase() === "S" ? -1 : 1)
  const lng =
    (Number(m[4]) + Number(m[5]) / 60) * (m[6]!.toUpperCase() === "W" ? -1 : 1)
  return { lat, lng }
}

function functionFlags(fn: string | undefined) {
  const f = (fn ?? "").padEnd(8, "-")
  return {
    isPort: f[0] === "1",
    isRail: f[1] !== "-" && f[1] !== "",
    isRoad: f[2] !== "-" && f[2] !== "",
    isAir: f[3] !== "-" && f[3] !== "",
    isMultimodal: f[5] !== "-" && f[5] !== "",
    isInlandWater: f[6] !== "-" && f[6] !== "",
  }
}

function kindsFromFlags(flags: ReturnType<typeof functionFlags>): string[] {
  const kinds: string[] = []
  if (flags.isPort) kinds.push("seaport")
  if (flags.isInlandWater) kinds.push("inland_water")
  if (flags.isRail) kinds.push("rail")
  if (flags.isRoad) kinds.push("road")
  if (flags.isAir) kinds.push("airport")
  if (flags.isMultimodal) kinds.push("multimodal")
  if (kinds.length === 0) kinds.push("other")
  return kinds
}

/** Country+Location is not unique in UNECE; keep the strongest row per code. */
function dedupeByCode(rows: CodeRow[]): CodeRow[] {
  const best = new Map<string, CodeRow>()
  for (const r of rows) {
    const code = `${r.Country}${r.Location}`
    const prev = best.get(code)
    if (!prev) {
      best.set(code, r)
      continue
    }
    const prevCoords = Boolean(prev.Coordinates?.trim())
    const nextCoords = Boolean(r.Coordinates?.trim())
    if (nextCoords && !prevCoords) {
      best.set(code, r)
      continue
    }
    if (prevCoords && !nextCoords) continue
    const prevDate = Number(prev.Date || 0)
    const nextDate = Number(r.Date || 0)
    if (nextDate >= prevDate) best.set(code, r)
  }
  return [...best.values()]
}

async function main() {
  const { path, release, dryRun } = parseArgs(process.argv.slice(2))
  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) throw new Error("DATABASE_URL is required")

  const rawRows = parseCsv(readFileSync(path, "utf8")).filter(
    (r) => r.Country && r.Location && (r.Change ?? "") !== "X"
  )
  const rows = dedupeByCode(rawRows)

  console.info(
    `[load-registry] ${rawRows.length} rows → ${rows.length} unique codes from ${path} release=${release} dryRun=${dryRun}`
  )

  if (dryRun) {
    const sample = rows.slice(0, 3).map((r) => `${r.Country}${r.Location}`)
    console.info(`[load-registry] sample`, sample)
    return
  }

  const sqlClient = postgres(databaseUrl)
  const db = createDrizzleDb(sqlClient)

  const countryNames = new Map<string, string>()
  for (const r of rows) {
    if (!countryNames.has(r.Country)) {
      countryNames.set(r.Country, r.Country)
    }
  }

  const countryValues = [...countryNames.entries()].map(([code, name]) => ({
    code,
    name,
  }))

  // Batch upserts
  for (let i = 0; i < countryValues.length; i += 200) {
    const batch = countryValues.slice(i, i + 200)
    await db
      .insert(countries)
      .values(batch)
      .onConflictDoUpdate({
        target: countries.code,
        set: { name: sql`excluded.name` },
      })
  }

  await db.delete(registrySnapshot)

  for (let i = 0; i < rows.length; i += 500) {
    const batch = rows.slice(i, i + 500)
    const snap = batch.map((r) => {
      const flags = functionFlags(r.Function)
      const coords = parseCoordinates(r.Coordinates)
      const subdivision = r.Subdivision
        ? `${r.Country}-${r.Subdivision}`
        : null
      return {
        code: `${r.Country}${r.Location}`,
        countryCode: r.Country,
        name: r.Name,
        nameAscii: r.NameWoDiacritics || toAsciiName(r.Name),
        subdivision,
        status: r.Status || null,
        functionRaw: r.Function || null,
        ...flags,
        iata: r.IATA || null,
        lat: coords?.lat ?? null,
        lng: coords?.lng ?? null,
        release,
        remarks: r.Remarks || null,
      }
    })
    await db.insert(registrySnapshot).values(snap)
  }

  // IATA column is sparse and not globally unique across codes — first wins.
  const usedIata = new Set<string>()
  for (let i = 0; i < rows.length; i += 500) {
    const batch = rows.slice(i, i + 500)
    const locRows = batch.map((r) => {
      const flags = functionFlags(r.Function)
      const coords = parseCoordinates(r.Coordinates)
      const code = `${r.Country}${r.Location}`
      const nameAscii = r.NameWoDiacritics || toAsciiName(r.Name)
      const subdivision = r.Subdivision
        ? `${r.Country}-${r.Subdivision}`
        : null
      const rawIata = (r.IATA || "").trim().toUpperCase()
      let iataCode: string | null = null
      if (rawIata && !usedIata.has(rawIata)) {
        usedIata.add(rawIata)
        iataCode = rawIata
      }
      return {
        code,
        iataCode,
        kinds: kindsFromFlags(flags),
        name: r.Name,
        nameAscii,
        city: nameAscii,
        countryCode: r.Country,
        countryName: r.Country,
        subdivision,
        lat: coords?.lat ?? null,
        lng: coords?.lng ?? null,
        registrySource: "unlocode" as const,
        registryRelease: release,
        registryStatus: r.Status || null,
        registryFunction: r.Function || null,
        isActive: true,
      }
    })

    await db
      .insert(locations)
      .values(locRows)
      .onConflictDoUpdate({
        target: locations.code,
        set: {
          name: sql`excluded.name`,
          nameAscii: sql`excluded.name_ascii`,
          kinds: sql`excluded.kinds`,
          subdivision: sql`excluded.subdivision`,
          lat: sql`excluded.lat`,
          lng: sql`excluded.lng`,
          registrySource: sql`excluded.registry_source`,
          registryRelease: sql`excluded.registry_release`,
          registryStatus: sql`excluded.registry_status`,
          registryFunction: sql`excluded.registry_function`,
          updatedAt: sql`now()`,
        },
      })
  }

  console.info(
    `[load-registry] done: ${countryValues.length} countries, ${rows.length} registry + locations upserted`
  )
  await sqlClient.end()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
