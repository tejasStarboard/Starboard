import { describe, expect, it } from "vite-plus/test"

import { carrierServesMode, vendorMatchesLane } from "./capabilities-match"
import { readFreightAccountDetails } from "./details-read"

const ningbo = {
  value: "CNNGB",
  code: "CNNGB",
  name: "Ningbo",
  countryCode: "CN",
}
const oakland = {
  value: "USOAK",
  code: "USOAK",
  name: "Oakland",
  countryCode: "US",
}

describe("vendor capability matching", () => {
  it("keeps a vendor with no capabilities eligible for its role", () => {
    expect(
      vendorMatchesLane(
        { roles: ["carrier"] },
        {
          service: "carriage",
          mode: "fcl",
          origin: ningbo,
          destination: oakland,
        }
      )
    ).toBe(true)
  })

  it("matches a carrier that covers both lane countries for the mode", () => {
    expect(
      vendorMatchesLane(
        {
          roles: ["carrier"],
          capabilities: [
            {
              service: "carriage",
              mode: "fcl",
              scopes: [
                { kind: "country", value: "CN" },
                { kind: "country", value: "US" },
              ],
            },
          ],
        },
        {
          service: "carriage",
          mode: "fcl",
          origin: ningbo,
          destination: oakland,
        }
      )
    ).toBe(true)
  })

  it("rejects a carrier whose mode or lane does not match", () => {
    const details = {
      roles: ["carrier"],
      capabilities: [
        {
          service: "carriage",
          mode: "lcl",
          scopes: [{ kind: "country", value: "CN" }],
        },
      ],
    }
    expect(
      vendorMatchesLane(details, {
        service: "carriage",
        mode: "fcl",
        origin: ningbo,
        destination: oakland,
      })
    ).toBe(false)
    expect(carrierServesMode(details, "fcl")).toBe(false)
    expect(carrierServesMode(details, "lcl")).toBe(true)
  })

  it("matches origin and destination agents on their lane end", () => {
    expect(
      vendorMatchesLane(
        {
          roles: ["origin_agent"],
          capabilities: [
            {
              service: "origin",
              scopes: [{ kind: "location", value: "CNNGB" }],
            },
          ],
        },
        {
          service: "origin",
          origin: ningbo,
          destination: oakland,
        }
      )
    ).toBe(true)
    expect(
      vendorMatchesLane(
        {
          roles: ["dest_agent"],
          capabilities: [
            {
              service: "destination",
              scopes: [{ kind: "country", value: "US" }],
            },
          ],
        },
        {
          service: "destination",
          origin: ningbo,
          destination: oakland,
        }
      )
    ).toBe(true)
    expect(
      vendorMatchesLane(
        { roles: ["customer"] },
        {
          service: "carriage",
          mode: "fcl",
          origin: ningbo,
          destination: oakland,
        }
      )
    ).toBe(false)
  })

  it("reads missing capability and service fields as empty defaults", () => {
    expect(
      readFreightAccountDetails({ roles: ["carrier"] }).capabilities
    ).toEqual([])
  })
})
