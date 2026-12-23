import { hasPermission, type PermissionChecker } from "@workspace/auth"
import { FxError, type FxRatesPort } from "@workspace/fx"
import { Hono } from "hono"

export class FxController {
  constructor(
    private readonly fx: FxRatesPort,
    private readonly permissions: PermissionChecker
  ) {}

  routes(): Hono {
    const app = new Hono()
    app.get(
      "/fx-rates",
      hasPermission(this.permissions, "quotes:read"),
      async (c) => {
        try {
          return c.json(await this.fx.getAllRates(c.req.query("base") ?? "USD"))
        } catch (err) {
          if (!(err instanceof FxError)) throw err
          return c.json(
            { error: err.code, message: err.message },
            err.code === "unavailable" ? 503 : 400
          )
        }
      }
    )
    return app
  }
}
