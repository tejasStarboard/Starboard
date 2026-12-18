import { Hono } from "hono"
import { logger } from "hono/logger"

import { HealthController } from "./controllers/health.controller"

export type BrowserWorkerDeps = {
  healthController: HealthController
}

export function createBrowserWorkerDeps(): BrowserWorkerDeps {
  return {
    healthController: new HealthController("browser-worker"),
  }
}

/** Worker host: health only. Jobs run via modules/jobs (DBOS), not HTTP. */
export class BrowserWorkerApplication {
  constructor(
    private readonly deps: BrowserWorkerDeps = createBrowserWorkerDeps()
  ) {}

  createApp(): Hono {
    const app = new Hono()
    app.use("*", logger())
    app.route("/", this.deps.healthController.routes())
    return app
  }
}

export function createBrowserWorkerApp() {
  return new BrowserWorkerApplication().createApp()
}
