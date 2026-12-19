import { vi } from "vite-plus/test"

import type {
  QuoteDao,
  QuoteDetail,
  QuoteHeader,
} from "../dao/quote.dao"

export function header(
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

export function detail(status: string, extra?: Partial<QuoteDetail>): QuoteDetail {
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
            rateOptionLabel: null,
            rateOptionKind: null,
            isRateAlternative: false,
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

export type QuoteDaoMock = {
  [K in keyof QuoteDao]: QuoteDao[K] & ReturnType<typeof vi.fn>
}

export function createDaoMock(overrides: Partial<QuoteDaoMock> = {}): QuoteDaoMock {
  return {
    listByOrg: vi.fn<QuoteDao["listByOrg"]>(),
    listOwners: vi.fn<QuoteDao["listOwners"]>(async () => []),
    listMeta: vi.fn<QuoteDao["listMeta"]>(async () => ({
      owners: [],
      customers: [],
      labels: [],
    })),
    getDetail: vi.fn<QuoteDao["getDetail"]>(),
    createDraft: vi.fn<QuoteDao["createDraft"]>(),
    saveDraft: vi.fn<QuoteDao["saveDraft"]>(async (input) =>
      detail("draft", {
        quote: header({
          status: "draft",
          totalBuyAmount: input.totalBuyAmount,
          totalSellAmount: input.totalSellAmount,
          version: 2,
        }),
      })
    ),
    send: vi.fn<QuoteDao["send"]>(async () => detail("sent")),
    setOutcome: vi.fn<QuoteDao["setOutcome"]>(async (input) =>
      detail(input.status)
    ),
    setStatus: vi.fn<QuoteDao["setStatus"]>(async (input) =>
      detail(input.status)
    ),
    setOwner: vi.fn<QuoteDao["setOwner"]>(async () => detail("draft")),
    applyPricingTier: vi.fn<QuoteDao["applyPricingTier"]>(async () =>
      detail("draft")
    ),
    revise: vi.fn<QuoteDao["revise"]>(async () => detail("draft")),
    listEvents: vi.fn<QuoteDao["listEvents"]>(async () => []),
    listHistory: vi.fn<QuoteDao["listHistory"]>(async () => []),
    getHistoryAt: vi.fn<QuoteDao["getHistoryAt"]>(async () => detail("draft")),
    restoreHistory: vi.fn<QuoteDao["restoreHistory"]>(async () =>
      detail("draft")
    ),
    createBookingRequest: vi.fn<QuoteDao["createBookingRequest"]>(async () => ({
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
    listBookingRequests: vi.fn<QuoteDao["listBookingRequests"]>(async () => []),
    getLatestQuoteSend: vi.fn<QuoteDao["getLatestQuoteSend"]>(async () => ({
      id: "send1",
      pdfStorageKey: null,
    })),
    setPdfStorageKey: vi.fn<QuoteDao["setPdfStorageKey"]>(async (input) => ({
      quoteSendId: input.quoteSendId,
    })),
    ...overrides,
  }
}

export function asQuoteDao(dao: QuoteDaoMock): QuoteDao {
  return dao
}
