import { InjectionToken } from "@workspace/module-kit"

import type { ServerEnv } from "./schema"

export interface ConfigPort {
  load(source?: Record<string, string | undefined>): ServerEnv
}

export const ConfigToken = new InjectionToken<ServerEnv>("ServerEnv")
