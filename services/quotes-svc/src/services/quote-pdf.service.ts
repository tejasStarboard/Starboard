import type { JobsPort } from "@workspace/jobs"
import { quoteStatusCapabilities } from "@workspace/quotes"
import type { StoragePort } from "@workspace/storage"

import type { ExportPdfResult, QuoteDao } from "../dao/quote.dao"
import { QuoteServiceError, rethrowDao } from "./quote-service-error"

export const QUOTE_PDF_JOB = "quote.pdf"

/** Minimal valid-ish PDF stub for scaffold export. */
const STUB_PDF_BYTES = new TextEncoder().encode(
  "%PDF-1.1\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n"
)

export async function exportQuotePdf(
  dao: QuoteDao,
  ports: {
    jobs?: JobsPort | null
    storage?: StoragePort | null
    runPdfInline?: boolean
  },
  input: { orgId: string; quoteId: string }
): Promise<ExportPdfResult> {
  const existing = await dao.getDetail(input.orgId, input.quoteId)
  if (!existing) {
    throw new QuoteServiceError("not_found", "Quote not found")
  }
  if (!quoteStatusCapabilities(existing.quote.status).canSetOutcome) {
    throw new QuoteServiceError(
      "invalid",
      "Quote must be sent before exporting a PDF"
    )
  }

  const version = existing.quote.version
  const payload = {
    quoteId: input.quoteId,
    orgId: input.orgId,
    version,
  }

  let send
  try {
    send = await dao.getLatestQuoteSend(input.orgId, input.quoteId)
  } catch (err) {
    rethrowDao(err)
  }
  if (!send) {
    throw new QuoteServiceError(
      "invalid",
      "No quote send record to attach PDF"
    )
  }

  const storageKey = `quotes/${input.orgId}/${input.quoteId}/sent/${send.id}/quote.pdf`
  const jobs = ports.jobs ?? null
  const runInline = ports.runPdfInline ?? true
  let jobId: string | null = null

  if (jobs) {
    const handle = await jobs.enqueue(QUOTE_PDF_JOB, payload, {
      dedupeKey: `quote.pdf:${input.quoteId}:${version}`,
    })
    jobId = handle.id
  }

  if (!runInline && jobs) {
    return {
      quoteId: input.quoteId,
      quoteSendId: send.id,
      storageKey,
      jobId,
    }
  }

  const storage = ports.storage ?? null
  if (storage) {
    await storage.putObject(storageKey, STUB_PDF_BYTES, "application/pdf")
  }

  try {
    await dao.setPdfStorageKey({
      orgId: input.orgId,
      quoteId: input.quoteId,
      quoteSendId: send.id,
      storageKey,
    })
  } catch (err) {
    rethrowDao(err)
  }

  return {
    quoteId: input.quoteId,
    quoteSendId: send.id,
    storageKey,
    jobId,
  }
}
