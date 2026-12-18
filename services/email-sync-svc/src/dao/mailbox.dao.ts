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
