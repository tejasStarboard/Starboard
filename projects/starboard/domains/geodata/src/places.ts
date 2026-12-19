/** Google Places / Geocoding shapes used by geodata-svc (door & city path). */

export type PlacePrediction = {
  placeId: string
  description: string
  mainText: string
  secondaryText: string
}

export type PlaceAddress = {
  placeId: string
  formattedAddress: string
  placeName: string
  streetNumber: string
  route: string
  city: string
  state: string
  zipcode: string
  country: string
  lat: number | null
  lng: number | null
}

export type GeocodeResult = {
  formattedAddress: string | null
  placeId: string | null
  city: string | null
  state: string | null
  country: string | null
  countryCode: string | null
  postalCode: string | null
  street: string | null
  lat: number | null
  lng: number | null
  locationType: string | null
  partialMatch: boolean
}

type AddressComponent = {
  long_name?: string
  short_name?: string
  types?: string[]
}

function component(
  components: AddressComponent[] | undefined,
  type: string,
  short = false
): string {
  const hit = components?.find((c) => c.types?.includes(type))
  if (!hit) return ""
  return (short ? hit.short_name : hit.long_name) ?? ""
}

function cityFromComponents(
  components: AddressComponent[] | undefined
): string {
  return (
    component(components, "locality") ||
    component(components, "sublocality_level_1") ||
    component(components, "sublocality_level_2") ||
    component(components, "sublocality") ||
    component(components, "administrative_area_level_2") ||
    component(components, "neighborhood")
  )
}

export function placeNameFromFormatted(formatted: string): string {
  return formatted.split(",")[0]?.trim() || ""
}

export function mapPlaceDetails(raw: {
  place_id?: string
  formatted_address?: string
  address_components?: AddressComponent[]
  geometry?: { location?: { lat?: number; lng?: number } }
}): PlaceAddress {
  const formatted = raw.formatted_address ?? ""
  const lat = raw.geometry?.location?.lat
  const lng = raw.geometry?.location?.lng
  return {
    placeId: raw.place_id ?? "",
    formattedAddress: formatted,
    placeName: placeNameFromFormatted(formatted),
    streetNumber: component(raw.address_components, "street_number"),
    route: component(raw.address_components, "route"),
    city: cityFromComponents(raw.address_components),
    state: component(
      raw.address_components,
      "administrative_area_level_1",
      true
    ),
    zipcode: component(raw.address_components, "postal_code"),
    country: component(raw.address_components, "country", true),
    lat: typeof lat === "number" ? lat : null,
    lng: typeof lng === "number" ? lng : null,
  }
}

export function mapGeocodeResult(raw: {
  place_id?: string
  formatted_address?: string
  partial_match?: boolean
  address_components?: AddressComponent[]
  geometry?: {
    location?: { lat?: number; lng?: number }
    location_type?: string
  }
}): GeocodeResult {
  const lat = raw.geometry?.location?.lat
  const lng = raw.geometry?.location?.lng
  const streetNumber = component(raw.address_components, "street_number")
  const route = component(raw.address_components, "route")
  const street = [streetNumber, route].filter(Boolean).join(" ") || null
  return {
    formattedAddress: raw.formatted_address ?? null,
    placeId: raw.place_id ?? null,
    city: cityFromComponents(raw.address_components) || null,
    state:
      component(raw.address_components, "administrative_area_level_1", true) ||
      null,
    country: component(raw.address_components, "country") || null,
    countryCode: component(raw.address_components, "country", true) || null,
    postalCode: component(raw.address_components, "postal_code") || null,
    street,
    lat: typeof lat === "number" ? lat : null,
    lng: typeof lng === "number" ? lng : null,
    locationType: raw.geometry?.location_type ?? null,
    partialMatch: Boolean(raw.partial_match),
  }
}

export function mapAutocompletePrediction(raw: {
  place_id?: string
  description?: string
  structured_formatting?: { main_text?: string; secondary_text?: string }
}): PlacePrediction {
  const description = raw.description ?? ""
  return {
    placeId: raw.place_id ?? "",
    description,
    mainText:
      raw.structured_formatting?.main_text ??
      placeNameFromFormatted(description),
    secondaryText: raw.structured_formatting?.secondary_text ?? "",
  }
}
