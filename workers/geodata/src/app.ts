import { Hono } from "hono"
import { logger } from "hono/logger"

import { HealthController } from "./controllers/health.controller"

export type GeodataWorkerDeps = {
  healthController: HealthController
}

export function createGeodataWorkerDeps(): GeodataWorkerDeps {
  return {
    healthController: new HealthController("geodata-worker"),
  }
}

/** Worker host: health only. Bulk loads run as CLI jobs / DBOS workflows. */
export class GeodataWorkerApplication {
  constructor(
    private readonly deps: GeodataWorkerDeps = createGeodataWorkerDeps()
  ) {}

  createApp(): Hono {
    const app = new Hono()
    app.use("*", logger())
    app.route("/", this.deps.healthController.routes())
    return app
  }
}

export function createGeodataWorkerApp() {
  return new GeodataWorkerApplication().createApp()
}
