import { describe, expect, test } from "vite-plus/test"

import {
  laneViaValues,
  sameViaPort,
  spotRouteMatchesLane,
  spotViaPorts,
} from "./spot-via-match"

describe("laneViaValues", () => {
  test("keeps origin via before destination via", () => {
    expect(laneViaValues("SGSIN", "KRPUS")).toEqual(["SGSIN", "KRPUS"])
    expect(laneViaValues("", "KRPUS")).toEqual(["KRPUS"])
    expect(laneViaValues(null, null)).toEqual([])
  })
})

describe("spotRouteMatchesLane", () => {
  test("matches a direct sailing when the lane has no via ports", () => {
    expect(spotRouteMatchesLane([], [])).toBe(true)
  })

  test("treats a via sailing as a different route when the lane is direct", () => {
    expect(
      spotRouteMatchesLane([], [{ code: "SGSIN", name: "Singapore" }])
    ).toBe(false)
  })

  test("matches the same via ports by code or name", () => {
    expect(
      spotRouteMatchesLane(
        [{ code: "SGSIN", name: "SGSIN" }],
        [{ code: "SGSIN", name: "Singapore" }]
      )
    ).toBe(true)
    expect(
      sameViaPort(
        { code: null, name: "Singapore" },
        { code: null, name: "singapore" }
      )
    ).toBe(true)
  })

  test("does not match when a via port differs or the order changes", () => {
    expect(
      spotRouteMatchesLane(
        [
          { code: "SGSIN", name: "Singapore" },
          { code: "KRPUS", name: "Busan" },
        ],
        [
          { code: "KRPUS", name: "Busan" },
          { code: "SGSIN", name: "Singapore" },
        ]
      )
    ).toBe(false)
  })
})

describe("spotViaPorts", () => {
  test("pairs each via name with its carrier code", () => {
    expect(
      spotViaPorts({
        viaPorts: ["Singapore"],
        viaPortCodes: ["SGSIN"],
      })
    ).toEqual([{ name: "Singapore", code: "SGSIN" }])
  })
})
