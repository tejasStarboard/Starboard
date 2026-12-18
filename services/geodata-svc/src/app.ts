import type { CachePort } from "@workspace/cache"
import {
  MemoryCacheAdapter,
  UpstashCacheAdapter,
} from "@workspace/cache"
import type { Db } from "@workspace/db"
import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"

import {
  GooglePlacesClient,
  resolveGoogleApiKey,
} from "./clients/google-places.client"
import { HealthController } from "./controllers/health.controller"
import { LocationController } from "./controllers/location.controller"
import { PlacesController } from "./controllers/places.controller"
import { DrizzleLocationDao } from "./dao/drizzle-location.dao"
import { LocationManager } from "./managers/location.manager"
import { PlacesManager } from "./managers/places.manager"
import { LocationService } from "./services/location.service"
import { PlacesService } from "./services/places.service"

export type GeodataSvcDeps = {
  healthController: HealthController
  locationController: LocationController
  placesController: PlacesController
}

export type CreateGeodataSvcDepsOptions = {
  db: Db
  cache?: CachePort
  googleApiKey?: string | null
}

function createCacheFromEnv(): CachePort {
  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN
  if (process.env.CACHE_PROVIDER === "upstash" && url && token) {
    return UpstashCacheAdapter.fromOptions({ url, token })
  }
  return new MemoryCacheAdapter()
}

/** Composition root: Controller → Manager → Service → DAO / clients. */
export function createGeodataSvcDeps(
  options: CreateGeodataSvcDepsOptions
): GeodataSvcDeps {
  const cache = options.cache ?? createCacheFromEnv()
  const apiKey =
    options.googleApiKey !== undefined
      ? options.googleApiKey
      : resolveGoogleApiKey()
  const placesClient = apiKey ? new GooglePlacesClient({ apiKey }) : null

  const locationService = new LocationService(new DrizzleLocationDao(options.db))
  const placesService = new PlacesService(placesClient, cache)

  return {
    healthController: new HealthController("geodata-svc"),
    locationController: new LocationController(
      new LocationManager(locationService)
    ),
    placesController: new PlacesController(new PlacesManager(placesService)),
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
    app.route("/", this.deps.placesController.routes())

    return app
  }
}

export function createGeodataSvcApp(options: CreateGeodataSvcDepsOptions) {
  return new GeodataSvcApplication(createGeodataSvcDeps(options)).createApp()
}
