import {
  hasPermission,
  parseUserFromHeaders,
  type PermissionChecker,
} from "@workspace/auth"
import { Hono } from "hono"
import { z } from "zod"

import type { EchoManager } from "../managers/echo.manager"

const echoSchema = z.object({
  message: z.string().min(1),
})

export class EchoController {
  constructor(
    private readonly manager: EchoManager,
    private readonly permissions: PermissionChecker
  ) {}

  routes(): Hono {
    const app = new Hono()

    app.post(
      "/echo",
      hasPermission(this.permissions, "quotes:write"),
      async (c) => {
        const user = parseUserFromHeaders(c.req.raw.headers)
        if (!user) {
          return c.json({ error: "unauthorized" }, 401)
        }

        const body = echoSchema.parse(await c.req.json())
        const result = await this.manager.echo(body.message)
        return c.json({ ...result, userId: user.id, email: user.email })
      }
    )

    return app
  }
}
