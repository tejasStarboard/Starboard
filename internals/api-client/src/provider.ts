import type { Container, ModuleProvider } from "@workspace/module-kit"

import {
  GatewayApiClient,
  type GatewayApiClientOptions,
} from "./adapters/gateway"
import { ApiClientToken, type ApiClientPort } from "./port"

export type ApiClientModuleConfig = {
  provider: "gateway"
} & GatewayApiClientOptions

export class ApiClientModule implements ModuleProvider {
  constructor(private readonly config: ApiClientModuleConfig) {}

  create(): ApiClientPort {
    return new GatewayApiClient(this.config)
  }

  register(container: Container): void {
    container.bind(ApiClientToken, this.create())
  }
}
