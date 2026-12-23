import { describe, expect, test } from "vite-plus/test"

import type { PortCandidate } from "@/rates/match/pick"
import { matchPort } from "@/rates/match/resolve"
import { spellings } from "@/rates/match/terms"

function port(
  name: string,
  countryCode: string,
  codes: string[],
  at: [number, number] | null = null,
  preferred = true
): PortCandidate {
  return {
    names: [name],
    countryCode,
    codes,
    lat: at?.[0] ?? null,
    lng: at?.[1] ?? null,
    preferred,
  }
}

/** Answers like Maersk, by the start of a city name. */
function carrier(ports: PortCandidate[]) {
  const asked: string[] = []
  return {
    asked,
    search: async (term: string) => {
      asked.push(term)
      return ports.filter((item) =>
        item.names[0]?.toLowerCase().startsWith(term.toLowerCase())
      )
    },
  }
}

const shanghai = port("Shanghai", "CN", ["CNSHA", "CNSGH"], [31.22, 121.45])
const shanghaiUs = port("Shanghai", "US", ["USAWU"], [37.55, -76.68], false)

describe("spellings", () => {
  test("drops the port list's endings, then words", () => {
    expect(
      spellings("Shanghai Hongqiao International Apt").map((item) => item.text)
    ).toEqual([
      "Shanghai Hongqiao International Apt",
      "Shanghai Hongqiao",
      "Shanghai",
    ])
  })

  test("splits double names and shortens single ones", () => {
    expect(
      spellings("Jawaharlal Nehru (Nhava Sheva)").map((item) => item.text)
    ).toContain("Nhava Sheva")
    expect(spellings("Antwerpen").map((item) => item.text)).toContain("Antwerp")
    expect(spellings("Port Klang").map((item) => item.text)).toEqual([
      "Port Klang",
    ])
  })
})

describe("matchPort", () => {
  test("finds the Shanghai airport code at Maersk's Shanghai", async () => {
    const maersk = carrier([shanghaiUs, shanghai])
    const match = await matchPort({
      place: {
        code: "CNSHA",
        name: "Shanghai Hongqiao International Apt",
        countryCode: "CN",
      },
      search: maersk.search,
    })
    expect(match).toEqual({ port: shanghai, note: null })
    expect(maersk.asked).toHaveLength(3)
  })

  test("matches Shanghai Pt by name without a note", async () => {
    const match = await matchPort({
      place: {
        code: "CNSHG",
        name: "Shanghai Pt",
        countryCode: "CN",
        lat: 30.63,
        lng: 122.07,
      },
      search: carrier([shanghai]).search,
    })
    expect(match).toEqual({ port: shanghai, note: null })
  })

  test("never crosses countries", async () => {
    const match = await matchPort({
      place: { code: "CNSHA", name: "Shanghai", countryCode: "CN" },
      search: carrier([shanghaiUs]).search,
    })
    expect(match).toBeNull()
  })

  test("uses the nearest port the carrier knows and says so", async () => {
    const match = await matchPort({
      place: {
        code: "CNXXX",
        name: "Yangshan",
        countryCode: "CN",
        lat: 30.63,
        lng: 122.07,
        nearby: [
          {
            code: "CNNOP",
            name: "Nowhere",
            lat: 30.7,
            lng: 122,
            distanceKm: 10,
          },
          {
            code: "CNSGH",
            name: "Shanghai",
            lat: 31.23,
            lng: 121.48,
            distanceKm: 87,
          },
        ],
      },
      search: carrier([shanghai]).search,
    })
    expect(match?.port).toBe(shanghai)
    expect(match?.note?.used).toBe("Shanghai")
    expect(match?.note?.distanceKm).toBeGreaterThan(80)
  })
})
