import type { JobsPort } from "@workspace/jobs"
import type { JsonObject } from "@workspace/module-kit"

import type { MailboxDao } from "../dao/mailbox.dao"
import type { ExtractService } from "./extract.service"

export const EXTRACT_JOB_NAME = "email.extract"

export type GraphNotificationItem = {
  subscriptionId?: string
  clientState?: string
  changeType?: string
  resource?: string
  resourceData?: Record<string, unknown>
}

export class WebhookService {
  constructor(
    private readonly dao: MailboxDao,
    private readonly jobs: JobsPort | null,
    private readonly extract: ExtractService,
    private readonly runInline: boolean
  ) {}

  async handleNotifications(input: {
    provider: string
    emailAddress: string
    items: GraphNotificationItem[]
  }): Promise<{ accepted: number; notificationIds: string[] }> {
    const mailbox = await this.dao.findByAddress(
      input.provider,
      input.emailAddress
    )
    if (!mailbox || mailbox.status !== "active") {
      throw new WebhookServiceError("mailbox_not_found", "Mailbox not found")
    }

    const notificationIds: string[] = []

    for (const item of input.items) {
      const clientStateOk =
        item.clientState && item.clientState === mailbox.clientState
          ? "ok"
          : "mismatch"

      if (clientStateOk !== "ok") {
        // Still record for audit; do not extract.
        const note = await this.dao.createNotification({
          mailboxId: mailbox.id,
          provider: input.provider,
          subscriptionId: item.subscriptionId ?? null,
          changeType: item.changeType ?? null,
          resource: item.resource ?? null,
          resourceData: item.resourceData ?? null,
          clientStateOk,
        })
        await this.dao.markNotification(note.id, {
          status: "rejected",
          errorMessage: "client_state_mismatch",
          processedAt: new Date(),
        })
        continue
      }

      const note = await this.dao.createNotification({
        mailboxId: mailbox.id,
        provider: input.provider,
        subscriptionId: item.subscriptionId ?? null,
        changeType: item.changeType ?? null,
        resource: item.resource ?? null,
        resourceData: item.resourceData ?? null,
        clientStateOk,
      })
      notificationIds.push(note.id)

      const payload: JsonObject = {
        notificationId: note.id,
        mailboxId: mailbox.id,
        orgId: mailbox.orgId,
        ownerUserId: mailbox.ownerUserId,
        provider: input.provider,
        emailAddress: mailbox.emailAddress,
      }

      if (this.jobs && !this.runInline) {
        const handle = await this.jobs.enqueue(EXTRACT_JOB_NAME, payload, {
          dedupeKey: note.id,
        })
        await this.dao.markNotification(note.id, {
          status: "queued",
          jobId: handle.id,
        })
      } else {
        await this.dao.markNotification(note.id, { status: "extracting" })
        // Fire-and-forget so webhook can return 202 quickly.
        void this.extract
          .run({
            notificationId: note.id,
            mailboxId: mailbox.id,
            orgId: mailbox.orgId,
            ownerUserId: mailbox.ownerUserId,
            provider: input.provider,
            emailAddress: mailbox.emailAddress,
          })
          .catch(async (err: unknown) => {
            const message =
              err instanceof Error ? err.message : "extract_failed"
            await this.dao.markNotification(note.id, {
              status: "failed",
              errorMessage: message,
              processedAt: new Date(),
            })
          })
      }
    }

    return { accepted: notificationIds.length, notificationIds }
  }
}

export class WebhookServiceError extends Error {
  constructor(
    readonly code: "mailbox_not_found" | "invalid",
    message: string
  ) {
    super(message)
    this.name = "WebhookServiceError"
  }
}
