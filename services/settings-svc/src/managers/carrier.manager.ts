import type {
  CarrierCredentialsInput,
  CarrierListItem,
  CarrierService,
} from "../services/carrier.service"

export class CarrierManager {
  constructor(private readonly carrierService: CarrierService) {}

  listCarriers(organizationId: string): Promise<CarrierListItem[]> {
    return this.carrierService.listCarriers(organizationId)
  }

  setCredentials(input: {
    organizationId: string
    userId: string
    slug: string
    credentials: CarrierCredentialsInput
  }): Promise<CarrierListItem> {
    return this.carrierService.setCredentials(input)
  }

  clearCredentials(input: {
    organizationId: string
    slug: string
  }): Promise<CarrierListItem> {
    return this.carrierService.clearCredentials(input)
  }
}
