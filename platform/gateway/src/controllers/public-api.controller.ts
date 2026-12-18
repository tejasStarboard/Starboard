import type { RateLimitPort } from "@workspace/rate-limit"
import type { UsagePort } from "@workspace/usage"
import { Hono } from "hono"

import { AppError } from "../errors"
import type { ApiKeyStore } from "../lib/api-keys"
import type { GatewayHonoEnv } from "../types"

export type PublicApiKeyMap = Record<string, string>

export class PublicApiController {
  constructor(
    private readonly envKeys: PublicApiKeyMap,
    private readonly rateLimit: RateLimitPort,
    private readonly usage: UsagePort,
    private readonly keyStore: ApiKeyStore | null
  ) {}

  routes(): Hono<GatewayHonoEnv> {
    const app = new Hono<GatewayHonoEnv>()

    app.get("/health", (c) =>
      c.json({ ok: true, service: "public-api", version: "v1" })
    )

    app.use("*", async (c, next) => {
      const auth = c.req.header("authorization") ?? ""
      const match = /^Bearer\s+(.+)$/i.exec(auth)
      const apiKey = match?.[1]?.trim()
      if (!apiKey) {
        throw new AppError({
          status: 401,
          code: "unauthorized",
          publicMessage: "Missing API key",
        })
      }

      let tenantId: string | null =
        apiKey in this.envKeys ? this.envKeys[apiKey]! : null
      if (!tenantId && this.keyStore) {
        tenantId = await this.keyStore.lookupTenantId(apiKey)
      }
      if (!tenantId) {
        throw new AppError({
          status: 401,
          code: "unauthorized",
          publicMessage: "Invalid API key",
        })
      }

      const limit = await this.rateLimit.check({
        key: `public:${apiKey.slice(0, 12)}`,
        limit: 60,
        windowSec: 60,
      })
      c.header("x-ratelimit-remaining", String(limit.remaining))
      c.header("x-ratelimit-reset", String(Math.floor(limit.resetAt / 1000)))
      if (!limit.allowed) {
        throw new AppError({
          status: 429,
          code: "rate_limited",
          publicMessage: "Rate limit exceeded",
        })
      }
      c.set("publicTenantId", tenantId)
      await next()
    })

    app.get("/whoami", async (c) => {
      const tenantId = c.get("publicTenantId")
      if (!tenantId) {
        throw new AppError({
          status: 401,
          code: "unauthorized",
          publicMessage: "Missing tenant",
        })
      }
      await this.usage.record({
        tenantId,
        metric: "public.api.whoami",
        quantity: 1,
      })
      return c.json({ tenantId, api: "public/v1" })
    })

    return app
  }
}
