export {
  LOCATION_KINDS,
  PLACE_ROLES,
  type LocationHit,
  type LocationKind,
  type PlaceRole,
  type ResolveCandidate,
} from "./types"
export {
  looksLikeIata,
  looksLikeUnlocode,
  normalizeAliasKey,
  normalizeCode,
  toAsciiName,
} from "./normalize"
export {
  distanceKm,
  scoreGatewayCandidate,
  scoreLocationHit,
  type ScoreQuery,
} from "./score"
export { resolveLocation, type ResolveInput } from "./resolve"
export {
  rankGateways,
  type GatewayCandidate,
  type GatewayQuery,
} from "./gateways"
export {
  mapAutocompletePrediction,
  mapGeocodeResult,
  mapPlaceDetails,
  placeNameFromFormatted,
  type GeocodeResult,
  type PlaceAddress,
  type PlacePrediction,
} from "./places"
