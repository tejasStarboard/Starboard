import type { FclResolvedPlace } from "@/rates/fcl/types"
import type { PortCandidate } from "@/rates/match/pick"
import {
  matchPort,
  noPortMessage,
  type PortNote,
  type PortRole,
} from "@/rates/match/resolve"
import { oneGet, type OnePageSession } from "@/rates/one/http"
import { asArray, asNumber, asRecord, asString } from "@/rates/read"

export type OnePlace = {
  code: string
  name: string
  countryCode: string
  locationType: "CY"
}

type OneLocationHit = PortCandidate & { place: OnePlace }

export async function resolveOnePlace(
  session: OnePageSession,
  place: FclResolvedPlace,
  role: PortRole
): Promise<{ port: OnePlace; note: PortNote | null }> {
  const match = await matchPort({
    place,
    searchCodes: true,
    search: (term) => searchOneLocations(session, term, role),
  })
  if (!match) {
    throw new Error(noPortMessage("ONE", role, place))
  }
  return { port: match.port.place, note: match.note }
}

async function searchOneLocations(
  session: OnePageSession,
  term: string,
  role: PortRole
): Promise<OneLocationHit[]> {
  if (!term.trim()) {
    return []
  }

  const payload = await oneGet(session, "/quotation/locations", {
    location: term,
    orgDest: role,
    searchFrom: "mdm",
    isGetRhq: "false",
  })

  return asArray(asRecord(payload)?.data).flatMap((item) => {
    const hit = readPlace(item)
    return hit ? [hit] : []
  })
}

function readPlace(value: unknown): OneLocationHit | null {
  const record = asRecord(value)
  const code =
    asString(record?.UNLocationCode) ?? asString(record?.locationCode)
  const name = asString(record?.displayedName)
  const countryCode = asString(record?.countryCode)
  const locationType = asString(record?.locationType)
  if (!record || !code || !name || !countryCode || locationType !== "CY") {
    return null
  }

  return {
    names: [name.split(",")[0]!.trim()],
    fullName: name,
    countryCode,
    codes: [code, asString(record.locationCode)],
    lat: asNumber(record.latitude),
    lng: asNumber(record.longitude),
    preferred: true,
    place: { code, name, countryCode, locationType: "CY" },
  }
}
