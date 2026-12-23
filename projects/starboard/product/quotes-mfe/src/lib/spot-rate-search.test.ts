import { describe, expect, test } from "vite-plus/test"

import { resolveViaPort } from "./spot-rate-search"

describe("resolveViaPort", () => {
  test("prefers a resolved carrier code over a resolved name", async () => {
    const lookUp = async (value: string | null) => {
      if (value === "SGSIN") return "SGSIN"
      if (value === "Singapore") return "SGSIN"
      return null
    }

    await expect(resolveViaPort("Singapore", "SGSIN", lookUp)).resolves.toEqual(
      {
        name: "Singapore",
        code: "SGSIN",
      }
    )
  })

  test("falls back to the name lookup, then the carrier code", async () => {
    const named = async (value: string | null) =>
      value === "Singapore" ? "SGSIN" : null
    await expect(resolveViaPort("Singapore", null, named)).resolves.toEqual({
      name: "Singapore",
      code: "SGSIN",
    })

    const missed = async () => null
    await expect(resolveViaPort("Singapore", "SGSIN", missed)).resolves.toEqual(
      {
        name: "Singapore",
        code: "SGSIN",
      }
    )
  })
})
