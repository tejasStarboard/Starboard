import type { Container, ModuleProvider } from "@workspace/module-kit"

import { ZodEnvConfigAdapter } from "./adapters/zod-env"
import { loadDotenvFiles } from "./dotenv"
import { resolveEnvSource } from "./env-source"
import { ConfigToken, type ConfigPort } from "./port"
import type { ServerEnv } from "./schema"
import { applyStarboardEnvDefaults } from "./starboard-defaults"

export class ConfigModule implements ModuleProvider {
  constructor(
    private readonly source?: Record<string, string | undefined>,
    private readonly loader: ConfigPort = new ZodEnvConfigAdapter()
  ) {}

  create(): ServerEnv {
    if (!this.source) {
      loadDotenvFiles()
    }
    const raw = resolveEnvSource(this.source)
    return this.loader.load(applyStarboardEnvDefaults(raw))
  }

  register(container: Container): void {
    container.bind(ConfigToken, this.create())
  }
}

/** Convenience for existing call sites. */
export function loadServerEnv(
  source?: Record<string, string | undefined>
): ServerEnv {
  if (!source) {
    loadDotenvFiles()
  }
  return new ZodEnvConfigAdapter().load(
    applyStarboardEnvDefaults(resolveEnvSource(source))
  )
}
