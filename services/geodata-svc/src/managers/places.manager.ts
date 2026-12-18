import type { PlacesService } from "../services/places.service"

export class PlacesManager {
  constructor(private readonly service: PlacesService) {}

  configured() {
    return this.service.configured()
  }

  autocomplete(input: { query: string; types?: string; limit?: number }) {
    return this.service.autocomplete(input)
  }

  placeDetails(placeId: string) {
    return this.service.placeDetails(placeId)
  }

  geocode(input: { address: string; countryHint?: string }) {
    return this.service.geocode(input)
  }
}
