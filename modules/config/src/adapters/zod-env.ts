import type { ConfigPort } from "../port"
import { serverEnvSchema, type ServerEnv } from "../schema"

export class ZodEnvConfigAdapter implements ConfigPort {
  load(source: Record<string, string | undefined>): ServerEnv {
    return serverEnvSchema.parse(source)
  }
}
