import type { Db } from "@workspace/db"
import type { JobsPort } from "@workspace/jobs"
import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"

import { HealthController } from "./controllers/health.controller"
import { MailboxController } from "./controllers/mailbox.controller"
import { WebhookController } from "./controllers/webhook.controller"
import { DrizzleMailboxDao } from "./dao/drizzle-mailbox.dao"
import { WebhookManager } from "./managers/webhook.manager"
import { ExtractService } from "./services/extract.service"
import { WebhookService } from "./services/webhook.service"

export type EmailSyncSvcDeps = {
  healthController: HealthController
  webhookController: WebhookController
  mailboxController: MailboxController
  extractService: ExtractService
}

export type EmailSyncSvcOptions = {
  db: Db
  jobs?: JobsPort | null
  quotesSvcUrl?: string
  internalToken?: string | null
  /** When true (default for memory jobs), extract runs in-process after ack. */
  runExtractInline?: boolean
}

/** Composition root: Controller → Manager → Service → DAO. */
export function createEmailSyncSvcDeps(
  options: EmailSyncSvcOptions
): EmailSyncSvcDeps {
  const dao = new DrizzleMailboxDao(options.db)
  const extractService = new ExtractService(dao, {
    quotesSvcUrl: options.quotesSvcUrl ?? "http://localhost:5300",
    internalToken: options.internalToken ?? null,
  })
  const webhookService = new WebhookService(
    dao,
    options.jobs ?? null,
    extractService,
    options.runExtractInline ?? true
  )
  const webhookManager = new WebhookManager(webhookService)

  return {
    healthController: new HealthController("email-sync-svc"),
    webhookController: new WebhookController(webhookManager),
    mailboxController: new MailboxController(
      options.db,
      options.internalToken ?? null
    ),
    extractService,
  }
}

export class EmailSyncSvcApplication {
  constructor(private readonly deps: EmailSyncSvcDeps) {}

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
    // Mounted at gateway as /api/v1/emails → stripPrefix leaves /webhook/...
    app.route("/", this.deps.webhookController.routes())
    app.route("/", this.deps.mailboxController.routes())

    return app
  }
}

export function createEmailSyncSvcApp(options: EmailSyncSvcOptions) {
  return new EmailSyncSvcApplication(
    createEmailSyncSvcDeps(options)
  ).createApp()
}
