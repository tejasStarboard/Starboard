import { Hono } from "hono"
import { z } from "zod"

import type { Db } from "@workspace/db"
import { mailboxes } from "@workspace/db/schema/email-sync"

const createMailboxSchema = z.object({
  orgId: z.string().trim().min(1),
  emailAddress: z.string().trim().email(),
  clientState: z.string().trim().min(8),
  ownerUserId: z.string().trim().nullable().optional(),
  provider: z.string().trim().optional(),
})

/**
 * Dev/admin mailbox registration. Gated by QUOTES_INTERNAL_TOKEN for Phase 4.
 * Settings UI can replace this later.
 */
export class MailboxController {
  constructor(
    private readonly db: Db,
    private readonly internalToken: string | null
  ) {}

  routes(): Hono {
    const app = new Hono()

    app.post("/mailboxes", async (c) => {
      if (!this.internalToken) {
        return c.json({ error: "internal_disabled" }, 503)
      }
      const header = c.req.header("x-internal-token")
      if (!header || header !== this.internalToken) {
        return c.json({ error: "unauthorized" }, 401)
      }

      const body = createMailboxSchema.parse(await c.req.json())
      const [row] = await this.db
        .insert(mailboxes)
        .values({
          orgId: body.orgId,
          emailAddress: body.emailAddress.toLowerCase(),
          clientState: body.clientState,
          ownerUserId: body.ownerUserId ?? null,
          provider: body.provider ?? "ms_graph",
        })
        .returning()

      return c.json(
        {
          id: row?.id,
          orgId: row?.orgId,
          emailAddress: row?.emailAddress,
          provider: row?.provider,
          status: row?.status,
        },
        201
      )
    })

    return app
  }
}
