import type { AuditPort } from "@workspace/audit"
import {
  AuthWithSuperadminPort,
  buildSuperadminSetCookie,
} from "@workspace/auth"
import { Hono } from "hono"

import { superadminActor } from "../lib/superadmin-actor"
import type { AuthManager } from "../managers/auth.manager"

export class AuthController {
  constructor(
    private readonly manager: AuthManager,
    private readonly adminAuth: AuthWithSuperadminPort | null,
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
        this.adminAuth &&
        method === "POST" &&
        path.endsWith("/sign-in/email")
      ) {
        const intercepted = await this.tryAdminSignIn(c.req.raw)
        if (intercepted) return intercepted
      }

      if (
        this.adminAuth &&
        method === "POST" &&
        (path.endsWith("/sign-out") || path.endsWith("/sign-out/"))
      ) {
        const adminPayload = this.adminAuth.readAdminPayload(c.req.raw.headers)
        const response = await this.manager.handleAuthRequest(c.req.raw)
        return this.withClearedAdminCookie(
          response,
          adminPayload
            ? adminPayload.actorEmail?.trim() || this.adminAuth.adminEmail
            : null
        )
      }

      return this.manager.handleAuthRequest(c.req.raw)
    })

    return app
  }

  private async tryAdminSignIn(request: Request): Promise<Response | null> {
    if (!this.adminAuth) return null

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

    if (!this.adminAuth.matchCredentials(email, password)) {
      return null
    }

    const actorEmail = email.trim().toLowerCase() || this.adminAuth.adminEmail
    const { sealed, session } = this.adminAuth.mintAdminCookie({
      actorEmail,
    })
    if (this.audit) {
      await this.audit.record({
        actor: superadminActor(actorEmail),
        action: "admin.sign_in",
        resource: "admin",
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
        name: session.user.name ?? "Superadmin",
        emailVerified: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    }

    return new Response(JSON.stringify(json), {
      status: 200,
      headers: {
        "content-type": "application/json",
        "set-cookie": buildSuperadminSetCookie(sealed, {
          secure: this.secureCookies,
        }),
      },
    })
  }

  private async withClearedAdminCookie(
    response: Response,
    actorEmail: string | null
  ): Promise<Response> {
    if (!this.adminAuth) return response

    if (actorEmail && this.audit) {
      await this.audit.record({
        actor: superadminActor(actorEmail),
        action: "admin.sign_out",
        resource: "admin",
      })
    }

    const headers = new Headers(response.headers)
    headers.append(
      "set-cookie",
      buildSuperadminSetCookie(null, { secure: this.secureCookies })
    )
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    })
  }
}
