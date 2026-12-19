import { beforeEach, describe, expect, test, vi } from "vite-plus/test"

import type { ApplyPricingTierInput } from "../dao/quote.dao"
import type { PricingTierDao, PricingTierRecord } from "../dao/pricing-tier.dao"
import { asQuoteDao, createDaoMock, detail } from "./quote.service.fixtures"
import { QuoteService, QuoteServiceError } from "./quote.service"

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
    const getDefault = vi.fn<PricingTierDao["getDefault"]>(async () => tier)
    const tiers: PricingTierDao = {
      listByOrg: vi.fn<PricingTierDao["listByOrg"]>(),
      getById: vi.fn<PricingTierDao["getById"]>(),
      getDefault,
      create: vi.fn<PricingTierDao["create"]>(),
      update: vi.fn<PricingTierDao["update"]>(),
      delete: vi.fn<PricingTierDao["delete"]>(),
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
      listByOrg: vi.fn<PricingTierDao["listByOrg"]>(),
      getById: vi.fn<PricingTierDao["getById"]>(async () => null),
      getDefault: vi.fn<PricingTierDao["getDefault"]>(),
      create: vi.fn<PricingTierDao["create"]>(),
      update: vi.fn<PricingTierDao["update"]>(),
      delete: vi.fn<PricingTierDao["delete"]>(),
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
