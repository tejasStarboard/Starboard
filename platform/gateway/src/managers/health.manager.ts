import type { HealthService, GatewayHealth } from "../services/health.service"

export class HealthManager {
  constructor(private readonly healthService: HealthService) {}

  getHealth(): GatewayHealth {
    return this.healthService.getHealth()
  }
}
