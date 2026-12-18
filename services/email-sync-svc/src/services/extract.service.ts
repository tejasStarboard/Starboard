import type { MailboxDao } from "../dao/mailbox.dao"

export type ExtractResult = {
  notificationId: string
  quoteId: string | null
  rfqId: string | null
  subject: string | null
  skipped?: boolean
  reason?: string
}

/**
 * Fetch (or stub) the inbound message and create an RFQ via quotes-svc.
 * Live Graph fetch lands when GRAPH_* credentials are configured.
 */
export class ExtractService {
  constructor(
    private readonly dao: MailboxDao,
    private readonly options: {
      quotesSvcUrl: string
      internalToken: string | null
    }
  ) {}

  async run(input: {
    notificationId: string
    mailboxId: string
    orgId: string
    ownerUserId: string | null
    provider: string
    emailAddress: string
  }): Promise<ExtractResult> {
    const notification = await this.dao.getNotification(input.notificationId)
    if (!notification) {
      return {
        notificationId: input.notificationId,
        quoteId: null,
        rfqId: null,
        subject: null,
        skipped: true,
        reason: "notification_not_found",
      }
    }

    // Phase 4 stub: derive subject from resource path / placeholder.
    // Production path: MS Graph GET /me/messages/{id} with app token.
    const providerMessageId =
      extractMessageId(notification.resource) ?? `stub-${input.notificationId}`
    const subject =
      `Email RFQ from ${input.emailAddress}` +
      (notification.changeType ? ` (${notification.changeType})` : "")
    const fromAddress = input.emailAddress

    if (!this.options.internalToken) {
      await this.dao.markNotification(input.notificationId, {
        status: "failed",
        errorMessage: "QUOTES_INTERNAL_TOKEN not configured",
        processedAt: new Date(),
      })
      return {
        notificationId: input.notificationId,
        quoteId: null,
        rfqId: null,
        subject,
        skipped: true,
        reason: "internal_token_missing",
      }
    }

    const userId = input.ownerUserId ?? "email-sync"
    const res = await fetch(
      `${this.options.quotesSvcUrl.replace(/\/$/, "")}/internal/rfqs`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-internal-token": this.options.internalToken,
        },
        body: JSON.stringify({
          orgId: input.orgId,
          userId,
          subject,
          customerEmailSnapshot: fromAddress,
          customerNameSnapshot: fromAddress,
        }),
      }
    )

    if (!res.ok) {
      const text = await res.text()
      await this.dao.markNotification(input.notificationId, {
        status: "failed",
        errorMessage: `quotes-svc ${res.status}: ${text.slice(0, 500)}`,
        processedAt: new Date(),
      })
      throw new Error(`quotes-svc create failed (${res.status})`)
    }

    const detail = (await res.json()) as {
      quote: { id: string }
      rfq: { id: string }
    }

    await this.dao.createEmailMessage({
      orgId: input.orgId,
      mailboxId: input.mailboxId,
      notificationId: input.notificationId,
      providerMessageId,
      subject,
      fromAddress,
      quoteId: detail.quote.id,
      rfqId: detail.rfq.id,
      rawPayload: {
        provider: input.provider,
        resource: notification.resource,
      },
    })

    await this.dao.markNotification(input.notificationId, {
      status: "processed",
      processedAt: new Date(),
    })

    return {
      notificationId: input.notificationId,
      quoteId: detail.quote.id,
      rfqId: detail.rfq.id,
      subject,
    }
  }
}

function extractMessageId(resource: string | null): string | null {
  if (!resource) return null
  const match = /Messages\/([^/?'"]+)/i.exec(resource)
  return match?.[1] ?? null
}
