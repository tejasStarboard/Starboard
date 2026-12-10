import type { Container, ModuleProvider } from "@workspace/module-kit"

import {
  BetterAuthAdapter,
  type BetterAuthAdapterOptions,
} from "./adapters/better-auth"
import { AuthToken, type AuthPort } from "./port"

export type AuthModuleConfig = {
  provider: "better-auth"
} & BetterAuthAdapterOptions

export class AuthModule implements ModuleProvider {
  constructor(private readonly config: AuthModuleConfig) {}

  create(): AuthPort {
    return new BetterAuthAdapter(this.config)
  }

  register(container: Container): void {
    container.bind(AuthToken, this.create())
  }
}
