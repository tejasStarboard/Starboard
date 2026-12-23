import type { Container, ModuleProvider } from "@workspace/module-kit"

import { CachedFxAdapter, type CachedFxOptions } from "./adapters/cached"
import {
  FrankfurterFxAdapter,
  type FrankfurterOptions,
} from "./adapters/frankfurter"
import { FxRatesToken, type FxRatesPort } from "./port"

export type FxModuleConfig = FrankfurterOptions & CachedFxOptions

export class FxModule implements ModuleProvider {
  constructor(private readonly config: FxModuleConfig = {}) {}

  create(): FxRatesPort {
    return new CachedFxAdapter(
      new FrankfurterFxAdapter(this.config),
      this.config
    )
  }

  register(container: Container): void {
    container.bind(FxRatesToken, this.create())
  }
}
