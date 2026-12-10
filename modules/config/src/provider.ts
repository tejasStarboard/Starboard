import type { Container, ModuleProvider } from "@workspace/module-kit"

import { ZodEnvConfigAdapter } from "./adapters/zod-env"
import { resolveEnvSource } from "./env-source"
import { ConfigToken, type ConfigPort } from "./port"
import type { ServerEnv } from "./schema"

export class ConfigModule implements ModuleProvider {
  constructor(
    private readonly source?: Record<string, string | undefined>,
    private readonly loader: ConfigPort = new ZodEnvConfigAdapter()
  ) {}

  create(): ServerEnv {
    return this.loader.load(resolveEnvSource(this.source))
  }

  register(container: Container): void {
    container.bind(ConfigToken, this.create())
  }
}

/** Convenience for existing call sites. */
export function loadServerEnv(
  source?: Record<string, string | undefined>
): ServerEnv {
  return new ZodEnvConfigAdapter().load(resolveEnvSource(source))
}
