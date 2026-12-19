import { beforeEach, describe, expect, test, vi } from "vite-plus/test"

import { asQuoteDao, createDaoMock, detail } from "./quote.service.fixtures"
import { QuoteService } from "./quote.service"

describe("QuoteService.restoreHistory", () => {
  let dao: ReturnType<typeof createDaoMock>
  let service: QuoteService

  beforeEach(() => {
    dao = createDaoMock()
    service = new QuoteService(asQuoteDao(dao))
  })

  test("replace restore rejects non-editable statuses", async () => {
    dao.getDetail.mockResolvedValue(detail("sent"))
    await expect(
      service.restoreHistory({
        orgId: "org1",
        quoteId: "q1",
        historyId: "h1",
        actorUserId: "u1",
        mode: "replace",
      })
    ).rejects.toMatchObject({ code: "not_editable" })
    expect(dao.restoreHistory).not.toHaveBeenCalled()
  })

  test("copy restore allows sent quotes", async () => {
    dao.getDetail.mockResolvedValue(detail("sent"))
    await service.restoreHistory({
      orgId: "org1",
      quoteId: "q1",
      historyId: "h1",
      actorUserId: "u1",
      mode: "copy",
    })
    expect(dao.restoreHistory).toHaveBeenCalledOnce()
  })

  test("replace restore allows draft quotes", async () => {
    dao.getDetail.mockResolvedValue(detail("draft"))
    await service.restoreHistory({
      orgId: "org1",
      quoteId: "q1",
      historyId: "h1",
      actorUserId: "u1",
      mode: "replace",
    })
    expect(dao.restoreHistory).toHaveBeenCalledOnce()
  })
})

describe("QuoteService.exportPdf", () => {
  test("requires a sent-family quote and a quote_send row", async () => {
    const dao = createDaoMock()
    dao.getDetail.mockResolvedValue(detail("draft"))
    const service = new QuoteService(asQuoteDao(dao), undefined, {
      storage: {
        putObject: vi.fn(),
        getSignedGetUrl: vi.fn(),
        deleteObject: vi.fn(),
      },
      runPdfInline: true,
    })

    await expect(
      service.exportPdf({ orgId: "org1", quoteId: "q1" })
    ).rejects.toMatchObject({ code: "invalid" })
  })

  test("writes stub PDF and stores key on latest send", async () => {
    const putObject = vi.fn(async () => undefined)
    const enqueue = vi.fn(async () => ({
      id: "job1",
      name: "quote.pdf",
      status: "queued" as const,
    }))
    const dao = createDaoMock()
    dao.getDetail.mockResolvedValue(detail("sent"))
    const service = new QuoteService(asQuoteDao(dao), undefined, {
      jobs: { enqueue, getStatus: vi.fn() },
      storage: {
        putObject,
        getSignedGetUrl: vi.fn(),
        deleteObject: vi.fn(),
      },
      runPdfInline: true,
    })

    const result = await service.exportPdf({ orgId: "org1", quoteId: "q1" })

    expect(result.storageKey).toBe("quotes/org1/q1/sent/send1/quote.pdf")
    expect(result.jobId).toBe("job1")
    expect(putObject).toHaveBeenCalledWith(
      result.storageKey,
      expect.any(Uint8Array),
      "application/pdf"
    )
    expect(dao.setPdfStorageKey).toHaveBeenCalledWith({
      orgId: "org1",
      quoteId: "q1",
      quoteSendId: "send1",
      storageKey: result.storageKey,
    })
  })

  test("missing send record is invalid", async () => {
    const dao = createDaoMock({
      getLatestQuoteSend: vi.fn(async () => null),
    })
    dao.getDetail.mockResolvedValue(detail("sent"))
    const service = new QuoteService(asQuoteDao(dao), undefined, {
      runPdfInline: true,
    })

    await expect(
      service.exportPdf({ orgId: "org1", quoteId: "q1" })
    ).rejects.toMatchObject({ code: "invalid" })
  })
})
