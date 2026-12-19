import type { PermissionChecker } from "@workspace/auth"
import { Hono } from "hono"

import type { QuoteManager } from "../managers/quote.manager"
import { registerQuoteHistoryRoutes } from "./quote-history.routes"
import { registerQuoteReadRoutes } from "./quote-read.routes"
import { registerQuoteWriteRoutes } from "./quote-write.routes"

export class QuoteController {
  constructor(
    private readonly manager: QuoteManager,
    private readonly permissions: PermissionChecker
  ) {}

  routes(): Hono {
    const app = new Hono()
    registerQuoteReadRoutes(app, this.manager, this.permissions)
    registerQuoteWriteRoutes(app, this.manager, this.permissions)
    registerQuoteHistoryRoutes(app, this.manager, this.permissions)
    return app
  }
}
