import type { LocationService } from "../services/location.service"

export class LocationManager {
  constructor(private readonly service: LocationService) {}

  search(input: {
    q: string
    kinds?: string[]
    countryCode?: string
    limit?: number
  }) {
    return this.service.search(input)
  }

  getByCode(code: string) {
    return this.service.getByCode(code)
  }

  resolve(input: {
    text: string
    countryHint?: string
    preferKinds?: string[]
    limit?: number
  }) {
    return this.service.resolve(input)
  }

  gateways(input: {
    lat: number
    lng: number
    kinds?: string[]
    countryCode?: string
    radiusKm?: number
    limit?: number
  }) {
    return this.service.gateways(input)
  }
}
