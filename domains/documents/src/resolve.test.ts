import { describe, expect, test } from "vite-plus/test"

import {
  buildProposalModel,
  sampleProposalQuote,
  seedProposalDocument,
} from "./proposal"
import { formatBindValue, readPath, resolveFieldValue } from "./resolve"
import { seedPackDocument } from "./seed"
import type { PackCatalog } from "@workspace/quotes-kernel"

describe("document resolver", () => {
  test("reads nested pack paths", () => {
    expect(readPath({ details: { incoterm: "FOB" } }, "details.incoterm")).toBe(
      "FOB"
    )
  })

  test("formats empty values", () => {
    expect(formatBindValue(null)).toBe("—")
    expect(formatBindValue(true)).toBe("Yes")
  })

  test("resolves a pack field from a row", () => {
    expect(
      resolveFieldValue(
        { details: { commodity: "Steel" } },
        {
          key: "commodity",
          label: "Commodity",
          fieldType: "text",
          required: false,
          filterable: false,
          hidden: false,
          sortOrder: 0,
          details: { path: "details.commodity" },
        }
      )
    ).toBe("Steel")
  })
})

describe("seedPackDocument", () => {
  test("seeds chrome and pack objects", () => {
    const pack: PackCatalog = {
      id: "freight",
      label: "Freight",
      version: 1,
      details: {},
      objects: [
        {
          key: "quote",
          label: "Shipment",
          sortOrder: 0,
          details: {},
          fields: [
            {
              key: "incoterm",
              label: "Incoterm",
              fieldType: "select",
              required: false,
              filterable: false,
              hidden: false,
              sortOrder: 0,
              details: { path: "details.incoterm" },
            },
          ],
        },
      ],
      layouts: [],
    }
    const document = seedPackDocument(pack)
    expect(document.blocks.some((block) => block.chrome === "header")).toBe(
      true
    )
    expect(document.blocks.some((block) => block.objectKey === "quote")).toBe(
      true
    )
  })
})

describe("proposal model", () => {
  test("maps the sample freight quote onto the Starboard proposal", () => {
    const model = buildProposalModel(sampleProposalQuote())
    expect(model.quoteNumber).toBe("8J885U")
    expect(model.routeBanner).toBe("CNSHA → USLAX")
    expect(model.equipment.map((row) => row.type)).toEqual([
      "20GP",
      "40GP",
      "40HC",
    ])
    expect(model.cards).toHaveLength(3)
    expect(model.grandTotal).toBe("18,075.00 USD")
    expect(model.originCountry).toBe("China")
    expect(model.destinationCountry).toBe("United States")
  })

  test("reads country and ocean mode from a UN/LOCODE stored as the place name", () => {
    const model = buildProposalModel({
      quote: {
        shortId: "XOCOYE",
        displayCurrency: "USD",
        totalSellAmount: "1965",
      },
      lanes: [
        {
          primaryServiceType: "fcl",
          originName: "CNSHA",
          destinationName: "NLRTM",
          cargos: [{ containerType: "40HC", pieces: 1 }],
          legs: [
            {
              carrierNameSnapshot: "Ocean Line Demo",
              fcl: { containerType: "40HC", containerQty: 1 },
              chargeLines: [
                {
                  name: "Ocean freight",
                  kind: "freight",
                  sellAmount: "1965",
                  isBaseFreight: true,
                },
              ],
            },
          ],
        },
      ],
    })
    expect(model.mode).toBe("Ocean FCL")
    expect(model.originCountry).toBe("China")
    expect(model.destinationCountry).toBe("Netherlands")
    expect(model.routeBanner).toBe("CNSHA → NLRTM")
  })

  test("seeds the proposal as selectable blocks", () => {
    const document = seedProposalDocument()
    expect(document.blocks.some((block) => block.role === "quote-meta")).toBe(
      true
    )
    expect(
      document.blocks.some((block) => block.role === "price-details")
    ).toBe(true)
    expect(document.blocks.some((block) => block.chrome === "header")).toBe(
      true
    )
  })
})
