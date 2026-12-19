import type { Db } from "@workspace/db"
import {
  emailMessages,
  inboundNotifications,
  mailboxes,
  type EmailMessageRow,
  type InboundNotificationRow,
  type MailboxRow,
} from "@workspace/db/schema/email-sync"
import type { JsonObject } from "@workspace/module-kit"
import { and, eq } from "drizzle-orm"

export type MailboxRecord = {
  id: string
  orgId: string
  provider: string
  emailAddress: string
  clientState: string
  ownerUserId: string | null
  status: string
}

export type InboundNotificationRecord = {
  id: string
  mailboxId: string
  provider: string
  subscriptionId: string | null
  changeType: string | null
  resource: string | null
  status: string
}

export type CreateNotificationInput = {
  mailboxId: string
  provider: string
  subscriptionId?: string | null
  changeType?: string | null
  resource?: string | null
  resourceData?: Record<string, unknown> | null
  clientStateOk?: string | null
}

export type CreateEmailMessageInput = {
  orgId: string
  mailboxId: string
  notificationId?: string | null
  providerMessageId?: string | null
  subject?: string | null
  fromAddress?: string | null
  fromName?: string | null
  bodyPreview?: string | null
  quoteId?: string | null
  rfqId?: string | null
  rawPayload?: Record<string, unknown> | null
}

export type EmailMessageRecord = {
  id: string
  orgId: string
  mailboxId: string
  subject: string | null
  fromAddress: string | null
  quoteId: string | null
  rfqId: string | null
}

export interface MailboxDao {
  findByAddress(
    provider: string,
    emailAddress: string
  ): Promise<MailboxRecord | null>
  createNotification(
    input: CreateNotificationInput
  ): Promise<InboundNotificationRecord>
  markNotification(
    id: string,
    patch: {
      status: string
      jobId?: string | null
      errorMessage?: string | null
      processedAt?: Date | null
    }
  ): Promise<void>
  getNotification(
    id: string
  ): Promise<(InboundNotificationRecord & { resource: string | null }) | null>
  createEmailMessage(
    input: CreateEmailMessageInput
  ): Promise<EmailMessageRecord>
}

function mapNotification(
  row: InboundNotificationRow
): InboundNotificationRecord {
  return {
    id: row.id,
    mailboxId: row.mailboxId,
    provider: row.provider,
    subscriptionId: row.subscriptionId,
    changeType: row.changeType,
    resource: row.resource,
    status: row.status,
  }
}

function mapEmailMessage(row: EmailMessageRow): EmailMessageRecord {
  return {
    id: row.id,
    orgId: row.orgId,
    mailboxId: row.mailboxId,
    subject: row.subject,
    fromAddress: row.fromAddress,
    quoteId: row.quoteId,
    rfqId: row.rfqId,
  }
}

function mapMailbox(row: MailboxRow): MailboxRecord {
  return {
    id: row.id,
    orgId: row.orgId,
    provider: row.provider,
    emailAddress: row.emailAddress,
    clientState: row.clientState,
    ownerUserId: row.ownerUserId,
    status: row.status,
  }
}

export const MailboxDao = class implements MailboxDao {
  constructor(private readonly db: Db) {}

  async findByAddress(
    provider: string,
    emailAddress: string
  ): Promise<MailboxRecord | null> {
    const normalized = emailAddress.trim().toLowerCase()
    const [row] = await this.db
      .select()
      .from(mailboxes)
      .where(
        and(
          eq(mailboxes.provider, provider),
          eq(mailboxes.emailAddress, normalized)
        )
      )
      .limit(1)
    return row ? mapMailbox(row) : null
  }

  async createNotification(
    input: CreateNotificationInput
  ): Promise<InboundNotificationRecord> {
    const [row] = await this.db
      .insert(inboundNotifications)
      .values({
        mailboxId: input.mailboxId,
        provider: input.provider,
        subscriptionId: input.subscriptionId ?? null,
        changeType: input.changeType ?? null,
        resource: input.resource ?? null,
        resourceData: (input.resourceData as JsonObject | null) ?? null,
        clientStateOk: input.clientStateOk ?? null,
        status: "received",
      })
      .returning()
    if (!row) throw new Error("failed to store notification")
    return mapNotification(row)
  }

  async markNotification(
    id: string,
    patch: {
      status: string
      jobId?: string | null
      errorMessage?: string | null
      processedAt?: Date | null
    }
  ): Promise<void> {
    await this.db
      .update(inboundNotifications)
      .set({
        status: patch.status,
        ...(patch.jobId !== undefined ? { jobId: patch.jobId } : {}),
        ...(patch.errorMessage !== undefined
          ? { errorMessage: patch.errorMessage }
          : {}),
        ...(patch.processedAt !== undefined
          ? { processedAt: patch.processedAt }
          : {}),
      })
      .where(eq(inboundNotifications.id, id))
  }

  async getNotification(
    id: string
  ): Promise<(InboundNotificationRecord & { resource: string | null }) | null> {
    const [row] = await this.db
      .select()
      .from(inboundNotifications)
      .where(eq(inboundNotifications.id, id))
      .limit(1)
    if (!row) return null
    return mapNotification(row)
  }

  async createEmailMessage(
    input: CreateEmailMessageInput
  ): Promise<EmailMessageRecord> {
    const [row] = await this.db
      .insert(emailMessages)
      .values({
        orgId: input.orgId,
        mailboxId: input.mailboxId,
        notificationId: input.notificationId ?? null,
        providerMessageId: input.providerMessageId ?? null,
        subject: input.subject ?? null,
        fromAddress: input.fromAddress ?? null,
        fromName: input.fromName ?? null,
        bodyPreview: input.bodyPreview ?? null,
        quoteId: input.quoteId ?? null,
        rfqId: input.rfqId ?? null,
        rawPayload: (input.rawPayload as JsonObject | null) ?? null,
      })
      .returning()
    if (!row) throw new Error("failed to store email message")
    return mapEmailMessage(row)
  }
}
