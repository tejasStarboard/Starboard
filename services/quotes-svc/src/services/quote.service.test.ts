import { beforeEach, describe, expect, test, vi } from "vite-plus/test"

import type {
  ApplyOfferInput,
  ApplyPricingTierInput,
  QuoteDao,
  QuoteDetail,
  QuoteHeader,
} from "../dao/quote.dao"
import type { PricingTierDao, PricingTierRecord } from "../dao/pricing-tier.dao"
import { QuoteService, QuoteServiceError } from "./quote.service"

function header(
  overrides: Partial<QuoteHeader> & Pick<QuoteHeader, "status">
): QuoteHeader {
  const now = new Date("2026-01-15T12:00:00.000Z")
  return {
    id: "q1",
    orgId: "org1",
    rfqId: "rfq1",
    quoteNumber: "Q-2026-0001",
    shortId: "ZWE6FM",
    customerCompanyType: "customer",
    version: 1,
    displayCurrency: "USD",
    incoterm: "FOB",
    commodity: null,
    validFrom: null,
    validTo: null,
    customerCompanyId: null,
    customerNameSnapshot: "Acme",
    customerEmailSnapshot: null,
    labels: [],
    totalSellAmount: "1100.0000",
    totalBuyAmount: "1000.0000",
    totalsAsOfVersion: 1,
    pricingTierId: null,
    pricingTierNameSnapshot: null,
    outcomeReason: null,
    ownerUserId: "user1",
    supersedesQuoteId: null,
    sentAt: null,
    wonAt: null,
    lostAt: null,
    expiredAt: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

function detail(status: string, extra?: Partial<QuoteDetail>): QuoteDetail {
  return {
    quote: header({ status }),
    rfq: {
      id: "rfq1",
      orgId: "org1",
      rfqNumber: "RFQ-2026-0001",
      source: "manual",
      subject: "SHA→LAX",
      customerCompanyId: null,
      customerNameSnapshot: "Acme",
      customerEmailSnapshot: null,
      currentQuoteId: "q1",
    },
    lanes: [
      {
        id: "lane1",
        quoteId: "q1",
        sortOrder: 0,
        primaryServiceType: "fcl",
        originName: "CNSHA",
        originCode: "CNSHA",
        originCountry: null,
        originViaName: null,
        originViaCode: null,
        originViaCountry: null,
        destinationName: "USLAX",
        destinationCode: "USLAX",
        destinationCountry: null,
        destinationViaName: null,
        destinationViaCode: null,
        destinationViaCountry: null,
        totalSellAmount: null,
        totalBuyAmount: null,
        cargos: [],
        legs: [
          {
            id: "leg1",
            laneId: "lane1",
            sortOrder: 0,
            serviceType: "fcl",
            inScope: true,
            scopeReason: null,
            originName: "CNSHA",
            originCode: "CNSHA",
            originCountry: null,
            destinationName: "USLAX",
            destinationCode: "USLAX",
            destinationCountry: null,
            carrierNameSnapshot: null,
            vendorNameSnapshot: null,
            vendorCompanyId: null,
            sourceRateId: null,
            transitDaysMin: null,
            transitDaysMax: null,
            fcl: {
              containerType: "40HC",
              containerQty: 1,
              freeDays: null,
              demurrageNotes: null,
            },
            air: null,
            cartage: null,
            chargeLines: [
              {
                id: "cl1",
                quoteId: "q1",
                legId: "leg1",
                sortOrder: 0,
                code: "OFR",
                name: "Ocean freight",
                kind: "freight",
                currency: "USD",
                buyAmount: "1000.0000",
                sellAmount: "1100.0000",
                quantity: null,
                unit: null,
                calcMethod: "flat",
                isBaseFreight: true,
                includedInTotal: true,
                marginMode: null,
                marginValue: null,
                marginSource: null,
                pricingTierId: null,
                sourceChargeId: null,
              },
            ],
          },
        ],
      },
    ],
    chargeLines: [],
    ...extra,
  }
}

type QuoteDaoMock = {
  [K in keyof QuoteDao]: ReturnType<typeof vi.fn>
}

function createDaoMock(overrides: Partial<QuoteDaoMock> = {}): QuoteDaoMock {
  return {
    listByOrg: vi.fn(),
    listOwners: vi.fn(async () => [] as Array<{ id: string; name: string }>),
    getDetail: vi.fn(),
    createDraft: vi.fn(),
    saveDraft: vi.fn(async (input) =>
      detail("draft", {
        quote: header({
          status: "draft",
          totalBuyAmount: input.totalBuyAmount,
          totalSellAmount: input.totalSellAmount,
          version: 2,
        }),
      })
    ),
    send: vi.fn(async () => detail("sent")),
    setOutcome: vi.fn(async (input) => detail(input.status)),
    setStatus: vi.fn(async (input) => detail(input.status)),
    setOwner: vi.fn(async () => detail("draft")),
    applyPricingTier: vi.fn(async () => detail("draft")),
    revise: vi.fn(async () => detail("draft")),
    listEvents: vi.fn(async () => []),
    createBookingRequest: vi.fn(async () => ({
      id: "br1",
      orgId: "org1",
      quoteId: "q1",
      quoteSendId: null,
      channel: "manual",
      status: "requested",
      notes: null,
      createdByUserId: "user1",
      createdAt: new Date(),
      updatedAt: new Date(),
      lines: [],
    })),
    listBookingRequests: vi.fn(async () => []),
    getLatestQuoteSend: vi.fn(async () => ({
      id: "send1",
      pdfStorageKey: null,
    })),
    setPdfStorageKey: vi.fn(async (input) => ({
      quoteSendId: input.quoteSendId,
    })),
    ...overrides,
  }
}

function asQuoteDao(dao: QuoteDaoMock): QuoteDao {
  return dao as unknown as QuoteDao
}

describe("QuoteService lifecycle guards", () => {
  let dao: ReturnType<typeof createDaoMock>
  let service: QuoteService

  beforeEach(() => {
    dao = createDaoMock()
    service = new QuoteService(asQuoteDao(dao))
  })

  test("send rejects non-sendable statuses", async () => {
    dao.getDetail.mockResolvedValue(detail("sent"))
    await expect(
      service.send({ orgId: "org1", quoteId: "q1", actorUserId: "u1" })
    ).rejects.toMatchObject({
      code: "not_editable",
    } satisfies Partial<QuoteServiceError>)
    expect(dao.send).not.toHaveBeenCalled()
  })

  test("send allows draft", async () => {
    dao.getDetail.mockResolvedValue(detail("draft"))
    await service.send({ orgId: "org1", quoteId: "q1", actorUserId: "u1" })
    expect(dao.send).toHaveBeenCalledOnce()
  })

  test("setOutcome rejects draft", async () => {
    dao.getDetail.mockResolvedValue(detail("draft"))
    await expect(
      service.setOutcome({
        orgId: "org1",
        quoteId: "q1",
        status: "won",
      })
    ).rejects.toMatchObject({ code: "invalid" })
    expect(dao.setOutcome).not.toHaveBeenCalled()
  })

  test("setOutcome allows sent → won", async () => {
    dao.getDetail.mockResolvedValue(detail("sent"))
    await service.setOutcome({
      orgId: "org1",
      quoteId: "q1",
      status: "won",
    })
    expect(dao.setOutcome).toHaveBeenCalledOnce()
  })

  test("revise rejects draft", async () => {
    dao.getDetail.mockResolvedValue(detail("draft"))
    await expect(
      service.revise({ orgId: "org1", quoteId: "q1", actorUserId: "u1" })
    ).rejects.toMatchObject({ code: "invalid" })
  })

  test("revise allows sent", async () => {
    dao.getDetail.mockResolvedValue(detail("sent"))
    await service.revise({ orgId: "org1", quoteId: "q1", actorUserId: "u1" })
    expect(dao.revise).toHaveBeenCalledOnce()
  })

  test("createBookingRequest rejects draft and loss", async () => {
    dao.getDetail.mockResolvedValue(detail("draft"))
    await expect(
      service.createBookingRequest({
        orgId: "org1",
        quoteId: "q1",
        actorUserId: "u1",
        channel: "manual",
      })
    ).rejects.toMatchObject({ code: "invalid" })

    dao.getDetail.mockResolvedValue(detail("loss"))
    await expect(
      service.createBookingRequest({
        orgId: "org1",
        quoteId: "q1",
        actorUserId: "u1",
        channel: "manual",
      })
    ).rejects.toMatchObject({ code: "invalid" })
  })

  test("createBookingRequest allows sent and won", async () => {
    dao.getDetail.mockResolvedValue(detail("sent"))
    await service.createBookingRequest({
      orgId: "org1",
      quoteId: "q1",
      actorUserId: "u1",
      channel: "manual",
    })
    expect(dao.createBookingRequest).toHaveBeenCalledOnce()

    dao.getDetail.mockResolvedValue(detail("won"))
    await service.createBookingRequest({
      orgId: "org1",
      quoteId: "q1",
      actorUserId: "u1",
      channel: "manual",
    })
    expect(dao.createBookingRequest).toHaveBeenCalledTimes(2)
  })

  test("missing quote maps to not_found", async () => {
    dao.getDetail.mockResolvedValue(null)
    await expect(service.get("org1", "missing")).rejects.toMatchObject({
      code: "not_found",
    })
  })
})

describe("QuoteService.saveDraft totals", () => {
  test("computes totals from charge lines including per_unit qty", async () => {
    const dao = createDaoMock()
    const service = new QuoteService(asQuoteDao(dao))

    await service.saveDraft({
      orgId: "org1",
      quoteId: "q1",
      lanes: [
        {
          sortOrder: 0,
          cargos: [],
          legs: [
            {
              sortOrder: 0,
              chargeLines: [
                {
                  sortOrder: 0,
                  name: "Ocean",
                  currency: "USD",
                  buyAmount: "1800",
                  sellAmount: "2000",
                  calcMethod: "flat",
                  includedInTotal: true,
                },
                {
                  sortOrder: 1,
                  name: "Air",
                  currency: "USD",
                  buyAmount: "2",
                  sellAmount: "3",
                  quantity: "100",
                  calcMethod: "per_unit",
                  includedInTotal: true,
                },
                {
                  sortOrder: 2,
                  name: "Optional",
                  currency: "USD",
                  buyAmount: "999",
                  sellAmount: "999",
                  includedInTotal: false,
                },
              ],
            },
          ],
        },
      ],
      chargeLines: [],
    })

    expect(dao.saveDraft).toHaveBeenCalledWith(
      expect.objectContaining({
        totalBuyAmount: "2000.0000",
        totalSellAmount: "2300.0000",
      })
    )
  })
})

describe("QuoteService.applyOffer", () => {
  test("merges offer charge lines onto first leg via saveDraft", async () => {
    const dao = createDaoMock()
    dao.getDetail.mockResolvedValue(detail("draft"))
    const service = new QuoteService(asQuoteDao(dao))

    const input: ApplyOfferInput = {
      orgId: "org1",
      quoteId: "q1",
      source: "rate",
      sourceRateId: "rate_fixture_sha_lax_fcl",
      carrierName: "Ocean Line Demo",
      originName: "CNSHA",
      destinationName: "USLAX",
      transitDaysMin: 14,
      transitDaysMax: 18,
      chargeLines: [
        {
          sortOrder: 0,
          name: "Ocean freight",
          kind: "freight",
          currency: "USD",
          buyAmount: "1800.0000",
          isBaseFreight: true,
          sourceChargeId: "sheet_ofr_1",
        },
        {
          sortOrder: 1,
          name: "Bunker",
          kind: "surcharge",
          currency: "USD",
          buyAmount: "120.0000",
          sourceChargeId: "sheet_baf_1",
        },
      ],
    }

    await service.applyOffer(input)

    expect(dao.saveDraft).toHaveBeenCalledWith(
      expect.objectContaining({
        lanes: [
          expect.objectContaining({
            originName: "CNSHA",
            destinationName: "USLAX",
            legs: [
              expect.objectContaining({
                sourceRateId: "rate_fixture_sha_lax_fcl",
                carrierNameSnapshot: "Ocean Line Demo",
                transitDaysMin: 14,
                transitDaysMax: 18,
                chargeLines: input.chargeLines,
              }),
            ],
          }),
        ],
        totalBuyAmount: "1920.0000",
      })
    )
  })

  test("refuses apply-offer on sent quotes", async () => {
    const dao = createDaoMock()
    dao.getDetail.mockResolvedValue(detail("sent"))
    const service = new QuoteService(asQuoteDao(dao))

    await expect(
      service.applyOffer({
        orgId: "org1",
        quoteId: "q1",
        source: "rate",
        sourceRateId: "r1",
        chargeLines: [
          {
            sortOrder: 0,
            name: "Freight",
            currency: "USD",
            buyAmount: "100",
          },
        ],
      })
    ).rejects.toMatchObject({ code: "not_editable" })
    expect(dao.saveDraft).not.toHaveBeenCalled()
  })
})

describe("QuoteService.applyPricingTier", () => {
  test("falls back to default 10% when no tier dao / no default", async () => {
    const dao = createDaoMock()
    dao.getDetail.mockResolvedValue(detail("draft"))
    const applySpy = vi.fn(async (input: ApplyPricingTierInput) => {
      expect(input.marginValue).toBe("10.0000")
      expect(input.pricingTierName).toBe("Default 10%")
      return detail("draft")
    })
    dao.applyPricingTier = applySpy
    const service = new QuoteService(asQuoteDao(dao))

    await service.applyPricingTier({ orgId: "org1", quoteId: "q1" })
    expect(applySpy).toHaveBeenCalledOnce()
  })

  test("uses org default tier when no id provided", async () => {
    const dao = createDaoMock()
    dao.getDetail.mockResolvedValue(detail("draft"))
    const tier: PricingTierRecord = {
      id: "tier1",
      orgId: "org1",
      name: "Standard 15%",
      isGlobalDefault: true,
      marginMode: "percentage",
      marginValue: "15.0000",
      minMarginPct: "5.0000",
      maxMarginPct: "40.0000",
      currency: "USD",
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    const getDefault = vi.fn(async () => tier)
    const tiers: PricingTierDao = {
      listByOrg: vi.fn(),
      getById: vi.fn(),
      getDefault,
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    }
    const applySpy = vi.fn(async (input: ApplyPricingTierInput) => {
      expect(input.pricingTierId).toBe("tier1")
      expect(input.marginValue).toBe("15.0000")
      expect(input.minMarginPct).toBe("5.0000")
      return detail("draft")
    })
    dao.applyPricingTier = applySpy
    const service = new QuoteService(asQuoteDao(dao), tiers)

    await service.applyPricingTier({ orgId: "org1", quoteId: "q1" })
    expect(getDefault).toHaveBeenCalledWith("org1")
    expect(applySpy).toHaveBeenCalledOnce()
  })

  test("unknown explicit tier id is not_found", async () => {
    const dao = createDaoMock()
    dao.getDetail.mockResolvedValue(detail("draft"))
    const tiers: PricingTierDao = {
      listByOrg: vi.fn(),
      getById: vi.fn(async () => null),
      getDefault: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    }
    const service = new QuoteService(asQuoteDao(dao), tiers)
    await expect(
      service.applyPricingTier({
        orgId: "org1",
        quoteId: "q1",
        pricingTierId: "missing",
      })
    ).rejects.toMatchObject({ code: "not_found" })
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
