/**
 * DBOS workflow name: quote.pdf
 * Payload: { quoteId, orgId, version }
 *
 * When JOBS_PROVIDER=dbos, the durable worker should render/stub a PDF,
 * putObject under quotes/{orgId}/{quoteId}/sent/{sendId}/quote.pdf, and
 * update quote_sends.pdf_storage_key. quotes-svc runs this inline under
 * JOBS_PROVIDER=memory.
 */
export const QUOTE_PDF_WORKFLOW = "quote.pdf"

export type QuotePdfPayload = {
  quoteId: string
  orgId: string
  version: number
  quoteSendId?: string
}
