import { describe, expect, test } from "vite-plus/test"

import type { QuoteDetail } from "./quote.types"
import {
  detailToSnapshot,
  snapshotMeta,
  snapshotToQuoteDetail,
  snapshotToSaveDraft,
} from "./quote-history"

function sampleDetail(): QuoteDetail {
  const now = new Date("2026-01-15T12:00:00.000Z")
  return {
    quote: {
      id: "q1",
      orgId: "org1",
      rfqId: "rfq1",
      quoteNumber: "Q-2026-0001",
      shortId: "ZWE6FM",
      status: "draft",
      version: 2,
      displayCurrency: "USD",
      incoterm: "FOB",
      commodity: "Coffee",
      validFrom: now,
      validTo: now,
      customerCompanyId: "c1",
      customerNameSnapshot: "Acme",
      customerEmailSnapshot: "a@acme.test",
      customerCompanyType: "customer",
      labels: ["priority"],
      totalSellAmount: "2000",
      totalBuyAmount: "1800",
      totalsAsOfVersion: 2,
      pricingTierId: "tier1",
      pricingTierNameSnapshot: "Standard",
      outcomeReason: null,
      ownerUserId: "u1",
      supersedesQuoteId: null,
      sentAt: null,
      wonAt: null,
      lostAt: null,
      expiredAt: null,
      createdAt: now,
      updatedAt: now,
    },
    rfq: {
      id: "rfq1",
      orgId: "org1",
      rfqNumber: "RFQ-2026-0001",
      source: "manual",
      subject: "Shanghai to LA",
      customerCompanyId: "c1",
      customerNameSnapshot: "Acme",
      customerEmailSnapshot: "a@acme.test",
      currentQuoteId: "q1",
    },
    lanes: [
      {
        id: "lane1",
        quoteId: "q1",
        sortOrder: 0,
        primaryServiceType: "fcl",
        originName: "Shanghai",
        originCode: "CNSHA",
        originCountry: "CN",
        originViaName: null,
        originViaCode: null,
        originViaCountry: null,
        destinationName: "Los Angeles",
        destinationCode: "USLAX",
        destinationCountry: "US",
        destinationViaName: null,
        destinationViaCode: null,
        destinationViaCountry: null,
        totalSellAmount: "2000",
        totalBuyAmount: "1800",
        cargos: [
          {
            id: "cargo1",
            laneId: "lane1",
            cargoType: "general",
            containerType: "40HC",
            pieces: 1,
            weightKg: "1000",
            volumeCbm: "12",
            chargeableWeightKg: null,
            isHazmat: false,
            notes: null,
          },
        ],
        legs: [
          {
            id: "leg1",
            laneId: "lane1",
            sortOrder: 0,
            serviceType: "fcl",
            inScope: true,
            scopeReason: null,
            originName: "Shanghai",
            originCode: "CNSHA",
            originCountry: "CN",
            destinationName: "Los Angeles",
            destinationCode: "USLAX",
            destinationCountry: "US",
            carrierNameSnapshot: "Maersk",
            vendorNameSnapshot: null,
            vendorCompanyId: null,
            sourceRateId: null,
            transitDaysMin: 18,
            transitDaysMax: 22,
            rateOptionLabel: null,
            rateOptionKind: null,
            isRateAlternative: false,
            fcl: {
              containerType: "40HC",
              containerQty: 1,
              freeDays: 7,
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
                buyAmount: "1800",
                sellAmount: "2000",
                quantity: "1",
                unit: null,
                calcMethod: "flat",
                isBaseFreight: true,
                includedInTotal: true,
                containerType: null,
                fromRate: false,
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
  }
}

describe("quote history snapshots", () => {
  test("round-trips a quote detail through JSON storage", () => {
    const snapshot = detailToSnapshot(sampleDetail())
    const restored = snapshotToQuoteDetail(snapshot)
    expect(restored?.quote.id).toBe("q1")
    expect(restored?.rfq.subject).toBe("Shanghai to LA")
    expect(restored?.lanes[0]?.cargos[0]?.containerType).toBe("40HC")
  })

  test("maps a snapshot into a save payload", () => {
    const detail = sampleDetail()
    const save = snapshotToSaveDraft("org1", "q2", detail)
    expect(save.quoteId).toBe("q2")
    expect(save.subject).toBe("Shanghai to LA")
    expect(save.validFrom).toBe("2026-01-15T12:00:00.000Z")
    expect(save.lanes[0]?.legs[0]?.chargeLines[0]?.name).toBe("Ocean freight")
    expect(snapshotMeta(detail)).toEqual({
      status: "draft",
      ownerUserId: "u1",
      pricingTierId: "tier1",
      pricingTierNameSnapshot: "Standard",
    })
  })

  test("rejects snapshots without a quote id", () => {
    expect(snapshotToQuoteDetail({ rfq: {}, quote: {} })).toBeNull()
    expect(snapshotToQuoteDetail(null)).toBeNull()
  })
})
