/**
 * DBOS workflow name: email.extract
 * Payload: { notificationId, mailboxId, orgId, ownerUserId, provider, emailAddress }
 *
 * The durable worker should call email-sync-svc extract (or quotes internal RFQ)
 * when JOBS_PROVIDER=dbos. Until a full Graph client is wired, email-sync-svc
 * runs extract inline under JOBS_PROVIDER=memory.
 */
export const EMAIL_EXTRACT_WORKFLOW = "email.extract"

export type EmailExtractPayload = {
  notificationId: string
  mailboxId: string
  orgId: string
  ownerUserId: string | null
  provider: string
  emailAddress: string
}
