import type { FclResolvedPlace } from "@/rates/fcl/types"
import type { PortCandidate } from "@/rates/match/pick"
import {
  matchPort,
  noPortMessage,
  type PortNote,
  type PortRole,
} from "@/rates/match/resolve"
import { ooclFetch, type OoclPageSession } from "@/rates/oocl/http"
import { asArray, asNumber, asRecord, asString } from "@/rates/read"

export type OoclPlace = {
  id: string
  name: string
  countryCode: string
  unlocode: string | null
}

type OoclCityHit = PortCandidate & { place: OoclPlace }

export async function resolveOoclPlace(
  session: OoclPageSession,
  place: FclResolvedPlace,
  role: PortRole
): Promise<{ port: OoclPlace; note: PortNote | null }> {
  const match = await matchPort({
    place,
    search: (term) => searchOoclCities(session, term),
  })
  if (!match) {
    throw new Error(noPortMessage("OOCL", role, place))
  }
  return { port: match.port.place, note: match.note }
}

async function searchOoclCities(
  session: OoclPageSession,
  cityName: string
): Promise<OoclCityHit[]> {
  const response = await ooclFetch(
    session,
    "/api/common/city/autoCompleteByCtryCodesAndCityName",
    { cityFullName: cityName }
  )
  if (response.status === 401 || response.status === 403) {
    throw new Error("Sign in to OOCL to get rates.")
  }
  if (response.status === 404) {
    return []
  }
  if (!response.ok) {
    throw new Error("Could not get rates.")
  }

  return asArray(await response.json()).flatMap((item) => {
    const hit = readCity(item)
    return hit ? [hit] : []
  })
}

function readCity(value: unknown): OoclCityHit | null {
  const record = asRecord(value)
  const id = asString(record?.id)
  const fullName = asString(record?.cityFullNameEn)
  const cityName = asString(record?.cityName)
  const name = fullName ?? cityName
  const countryCode = asString(record?.ctryCode)
  if (!record || !id || !name || !countryCode) {
    return null
  }

  const unlocode = asString(record.unlocode)?.trim() || null
  const shortName = (fullName ?? name).split(",")[0]!.trim()
  return {
    names: cityName ? [cityName, shortName] : [shortName],
    fullName: name,
    countryCode,
    codes: [unlocode],
    lat: asNumber(record.latitude),
    lng: asNumber(record.longitude),
    preferred: true,
    place: { id, name, countryCode, unlocode },
  }
}
