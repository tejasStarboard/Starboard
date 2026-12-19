import type { FlagDefinition } from "@workspace/feature-flags"
import { createDrizzleDb } from "@workspace/db"
import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"
import postgres from "postgres"

import { FlagsController } from "./controllers/flags.controller"
import { HealthController } from "./controllers/health.controller"
import { FlagDao } from "./dao/flag.dao"
import { InMemoryFlagDao } from "./dao/in-memory-flag.dao"
import { FlagsManager } from "./managers/flags.manager"
import { FlagService } from "./services/flag.service"

const defaultSeed: FlagDefinition[] = [
  {
    key: "example.new-checkout",
    enabled: false,
    description: "Sample flag — safe to delete",
    percentage: 0,
  },
]

export type FeatureFlagsDeps = {
  flagsController: FlagsController
  healthController: HealthController
}

function createFlagDao(seed: FlagDefinition[]): FlagDao {
  const databaseUrl = process.env.DATABASE_URL
  if (databaseUrl) {
    const client = postgres(databaseUrl)
    return new FlagDao(createDrizzleDb(client))
  }
  return new InMemoryFlagDao(seed)
}

/** Composition root for the feature-flags process. */
export function createFeatureFlagsDeps(
  seed: FlagDefinition[] = defaultSeed
): FeatureFlagsDeps {
  const dao = createFlagDao(seed)
  const flagService = new FlagService(dao)
  const flagsManager = new FlagsManager(flagService)

  return {
    flagsController: new FlagsController(flagsManager),
    healthController: new HealthController(),
  }
}

export class FeatureFlagsApplication {
  constructor(
    private readonly deps: FeatureFlagsDeps = createFeatureFlagsDeps()
  ) {}

  createApp(): Hono {
    const app = new Hono()

    app.use("*", logger())
    app.use(
      "*",
      cors({
        origin: [
          "http://localhost:5100",
          "http://localhost:5108",
          "http://localhost:5109",
          "http://localhost:5120",
          "http://localhost:5124",
          "http://localhost:5200",
        ],
        credentials: true,
      })
    )

    app.route("/", this.deps.healthController.routes())
    app.route("/", this.deps.flagsController.routes())

    return app
  }
}

export function createFeatureFlagsApp() {
  return new FeatureFlagsApplication().createApp()
}
