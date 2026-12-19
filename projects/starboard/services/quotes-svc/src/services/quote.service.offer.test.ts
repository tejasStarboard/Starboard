import { describe, expect, test } from "vite-plus/test"

import type { ApplyOfferInput } from "../dao/quote.dao"
import { asQuoteDao, createDaoMock, detail } from "./quote.service.fixtures"
import { QuoteService } from "./quote.service"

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
