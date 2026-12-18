import type { Db } from "@workspace/db"
import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"

import { HealthController } from "./controllers/health.controller"
import { LocationController } from "./controllers/location.controller"
import { DrizzleLocationDao } from "./dao/drizzle-location.dao"
import { LocationManager } from "./managers/location.manager"
import { LocationService } from "./services/location.service"

export type GeodataSvcDeps = {
  healthController: HealthController
  locationController: LocationController
}

export type CreateGeodataSvcDepsOptions = {
  db: Db
}

/** Composition root: Controller → Manager → Service → DAO. */
export function createGeodataSvcDeps(
  options: CreateGeodataSvcDepsOptions
): GeodataSvcDeps {
  const locationService = new LocationService(new DrizzleLocationDao(options.db))
  return {
    healthController: new HealthController("geodata-svc"),
    locationController: new LocationController(
      new LocationManager(locationService)
    ),
  }
}

export class GeodataSvcApplication {
  constructor(private readonly deps: GeodataSvcDeps) {}

  createApp(): Hono {
    const app = new Hono()

    app.use("*", logger())
    app.use(
      "*",
      cors({
        origin: ["http://localhost:5100", "http://localhost:5200"],
        credentials: true,
      })
    )

    app.route("/", this.deps.healthController.routes())
    app.route("/", this.deps.locationController.routes())

    return app
  }
}

export function createGeodataSvcApp(options: CreateGeodataSvcDepsOptions) {
  return new GeodataSvcApplication(createGeodataSvcDeps(options)).createApp()
}
