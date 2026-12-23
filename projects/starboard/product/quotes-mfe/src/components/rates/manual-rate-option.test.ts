import { describe, expect, test } from "vite-plus/test"

import { createOptionFromManual } from "@/components/rates/rate-option-model"

const base = {
  vendor: "Vendor",
  vendorCompanyId: null,
  carrier: "Carrier",
  currency: "USD",
  validFrom: "",
  validTo: "",
}

describe("createOptionFromManual", () => {
  test("writes one freight line for each quote container", () => {
    const option = createOptionFromManual(
      {
        ...base,
        flatRate: false,
        buyAmount: "0",
        equipmentRates: [
          { equipmentType: "20GP", quantity: 2, buyAmount: "100" },
          { equipmentType: "40HC", quantity: 1, buyAmount: "180" },
        ],
      },
      "Shanghai",
      "Rotterdam",
      []
    )
    expect(option.lines.map((line) => line.containerLabel)).toEqual([
      "20GP",
      "40HC",
    ])
    expect(option.lines.map((line) => line.quantity)).toEqual(["2", "1"])
    expect(option.lines.every((line) => line.unit === "Per Eq")).toBe(true)
  })

  test("writes one flat freight line", () => {
    const option = createOptionFromManual(
      {
        ...base,
        flatRate: true,
        buyAmount: "900",
        equipmentRates: [],
      },
      null,
      null,
      []
    )
    expect(option.lines).toHaveLength(1)
    expect(option.lines[0]?.unit).toBe("Flat")
    expect(option.lines[0]?.quantity).toBe("1")
    expect(option.lines[0]?.buyAmount).toBe("900.00")
  })
})
