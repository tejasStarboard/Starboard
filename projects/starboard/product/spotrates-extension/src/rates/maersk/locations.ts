import type { FclResolvedPlace } from "@/rates/fcl/types"
import { maerskLocationFetch } from "@/rates/maersk/http"
import { asArray, asBoolean, asRecord, asString } from "@/rates/maersk/read"
import type { PortCandidate } from "@/rates/match/pick"
import {
  matchPort,
  noPortMessage,
  type PortNote,
  type PortRole,
} from "@/rates/match/resolve"
import { asNumber } from "@/rates/read"

export type MaerskOfferPlace = {
  maerskGeoId: string
  maerskRkstCode: string
  countryCode: string
  maerskServiceMode: "CY"
  name: string
}

type MaerskLocationHit = PortCandidate & {
  cityName: string
  countryName: string
  regionName: string | null
  maerskGeoLocationId: string
  maerskRkstCode: string
}

export async function resolveMaerskPlace(
  place: FclResolvedPlace,
  role: PortRole
): Promise<{ offer: MaerskOfferPlace; note: PortNote | null }> {
  const match = await matchPort({ place, search: searchMaerskLocations })
  if (!match) {
    throw new Error(noPortMessage("Maersk", role, place))
  }

  const { port, note } = match
  const region = port.regionName ? ` (${port.regionName})` : ""
  return {
    offer: {
      maerskGeoId: port.maerskGeoLocationId,
      maerskRkstCode: port.maerskRkstCode,
      countryCode: port.countryCode,
      maerskServiceMode: "CY",
      name: `${port.cityName}${region}, ${port.countryName}`,
    },
    note,
  }
}

async function searchMaerskLocations(
  cityName: string
): Promise<MaerskLocationHit[]> {
  const params = new URLSearchParams({
    cityName,
    includeSubCity: "true",
    pageSize: "50",
    sort: "cityName",
    type: "city",
  })
  const response = await maerskLocationFetch(
    `https://api.maersk.com/synergy/reference-data/geography/locations?${params}`
  )
  // Maersk answers 404 when no city starts with the name.
  if (response.status === 404) {
    return []
  }
  if (!response.ok) {
    throw new Error("Could not get rates.")
  }

  return asArray(await response.json()).flatMap((item) => {
    const hit = readLocationHit(item)
    return hit ? [hit] : []
  })
}

function readLocationHit(value: unknown): MaerskLocationHit | null {
  const record = asRecord(value)
  if (!record) {
    return null
  }

  const cityName = asString(record.cityName)
  const countryCode = asString(record.countryCode)
  const countryName = asString(record.countryName)
  const maerskGeoLocationId = asString(record.maerskGeoLocationId)
  const maerskRkstCode = asString(record.maerskRkstCode)
  if (
    !cityName ||
    !countryCode ||
    !countryName ||
    !maerskGeoLocationId ||
    !maerskRkstCode
  ) {
    return null
  }

  return {
    cityName,
    names: [cityName],
    countryCode,
    codes: [asString(record.unLocCode), maerskRkstCode],
    lat: asNumber(record.latitude),
    lng: asNumber(record.longitude),
    preferred: asBoolean(record.hasMaerskContainerYard),
    countryName,
    regionName: asString(record.regionName),
    maerskGeoLocationId,
    maerskRkstCode,
  }
}
