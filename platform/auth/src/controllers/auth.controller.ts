import type { AuditPort } from "@workspace/audit"
import {
  AuthWithOpsPort,
  buildOpsSetCookie,
} from "@workspace/auth"
import { Hono } from "hono"

import { opsActor } from "../lib/ops-actor"
import type { AuthManager } from "../managers/auth.manager"

export class AuthController {
  constructor(
    private readonly manager: AuthManager,
    private readonly opsAuth: AuthWithOpsPort | null,
    private readonly audit: AuditPort | null,
    private readonly secureCookies: boolean
  ) {}

  routes(): Hono {
    const app = new Hono()

    app.get("/session", async (c) => {
      const session = await this.manager.getSession(c.req.raw.headers)
      return c.json({ session })
    })

    app.on(["GET", "POST"], "/auth/*", async (c) => {
      const path = new URL(c.req.url).pathname
      const method = c.req.method.toUpperCase()

      if (
        this.opsAuth &&
        method === "POST" &&
        path.endsWith("/sign-in/email")
      ) {
        const intercepted = await this.tryOpsSignIn(c.req.raw)
        if (intercepted) return intercepted
      }

      if (
        this.opsAuth &&
        method === "POST" &&
        (path.endsWith("/sign-out") || path.endsWith("/sign-out/"))
      ) {
        const hadOps = Boolean(this.opsAuth.readOpsPayload(c.req.raw.headers))
        const response = await this.manager.handleAuthRequest(c.req.raw)
        return this.withClearedOpsCookie(response, hadOps)
      }

      return this.manager.handleAuthRequest(c.req.raw)
    })

    return app
  }

  private async tryOpsSignIn(request: Request): Promise<Response | null> {
    if (!this.opsAuth) return null

    let body: { email?: string; password?: string }
    try {
      body = (await request.clone().json()) as {
        email?: string
        password?: string
      }
    } catch {
      return null
    }

    const email = body.email
    const password = body.password
    if (!email || !password) return null

    if (!this.opsAuth.matchCredentials(email, password)) {
      return null
    }

    const { sealed, session } = this.opsAuth.mintOpsCookie()
    if (this.audit) {
      await this.audit.record({
        actor: opsActor(this.opsAuth.opsEmail),
        action: "ops.sign_in",
        resource: "ops",
        metadata: { method: "email" },
      })
    }

    // Shape compatible with Better Auth email sign-in success.
    const json = {
      redirect: false,
      token: sealed.slice(0, 32),
      user: {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name ?? "Ops",
        emailVerified: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    }

    return new Response(JSON.stringify(json), {
      status: 200,
      headers: {
        "content-type": "application/json",
        "set-cookie": buildOpsSetCookie(sealed, {
          secure: this.secureCookies,
        }),
      },
    })
  }

  private async withClearedOpsCookie(
    response: Response,
    hadOps: boolean
  ): Promise<Response> {
    if (!this.opsAuth) return response

    if (hadOps && this.audit) {
      await this.audit.record({
        actor: opsActor(this.opsAuth.opsEmail),
        action: "ops.sign_out",
        resource: "ops",
      })
    }

    const headers = new Headers(response.headers)
    headers.append(
      "set-cookie",
      buildOpsSetCookie(null, { secure: this.secureCookies })
    )
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    })
  }
}
