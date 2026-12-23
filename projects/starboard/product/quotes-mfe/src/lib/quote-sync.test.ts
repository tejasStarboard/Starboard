import type {
  SpotExtensionMessage,
  SpotPageMessage,
} from "@workspace/quotes/spot-link"
import { describe, expect, test } from "vite-plus/test"

import { buildQuoteInputs, createQuoteSync } from "./quote-sync"

const spot = { on: false, departsFrom: "2026-12-24", searchedAt: null }

const lane = {
  serviceMode: "fcl",
  spot,
  origin: "Shanghai",
  destination: null,
  containers: [
    { containerType: "40HC", qty: 2, weightKg: "" },
    { containerType: "20GP", qty: 1, weightKg: "8000" },
  ],
}

const lookUp = async (value: string | null) =>
  value === "Shanghai" ? "CNSHA" : null

describe("buildQuoteInputs", () => {
  test("sends port codes and containers, with a weight for each", async () => {
    expect(await buildQuoteInputs("q1", lane, lookUp)).toEqual({
      quoteId: "q1",
      originCode: "CNSHA",
      destinationCode: "",
      containers: [
        { containerType: "40HC", qty: 2, weightKg: 10000 },
        { containerType: "20GP", qty: 1, weightKg: 8000 },
      ],
      spot,
    })
  })

  test("shares nothing for a lane that is not full containers", async () => {
    const air = { ...lane, serviceMode: "air" }
    expect(await buildQuoteInputs("q1", air, lookUp)).toBeNull()
  })
})

describe("quote sync", () => {
  function setup() {
    const sent: SpotPageMessage[] = []
    const saved = new Map<string, string>()
    let say: (message: SpotExtensionMessage) => void = () => {}
    const sync = createQuoteSync({
      openLink: ({ onMessage }) => {
        say = onMessage
        return {
          send: (message) => sent.push(message),
          close: () => {},
        }
      },
      storage: () => ({
        getItem: (key) => saved.get(key) ?? null,
        setItem: (key, value) => void saved.set(key, value),
      }),
    })
    const quotes = () =>
      sent.map((message) =>
        message.type === "quote-inputs"
          ? (message.quote?.quoteId ?? null)
          : message.type
      )
    return { sync, quotes, say: (m: SpotExtensionMessage) => say(m) }
  }

  const inputs = {
    quoteId: "q1",
    originCode: "CNSHA",
    destinationCode: "USLAX",
    containers: [],
    spot,
  }

  test("passes on the panel's ask only for the quote on screen", () => {
    const { sync, say } = setup()
    const asked: string[] = []
    sync.onEnable((etd) => asked.push(etd))
    sync.show(inputs)
    say({ type: "enable-spot", quoteId: "q2", etd: "2027-01-01" })
    say({ type: "enable-spot", quoteId: "q1", etd: "2027-01-02" })

    expect(asked).toEqual(["2027-01-02"])
  })

  test("starts on, and takes the quote back when switched off", () => {
    const { sync, quotes } = setup()
    expect(sync.isOn()).toBe(true)
    sync.show(inputs)
    sync.setOn(false)
    sync.show(inputs)
    sync.setOn(true)

    expect(quotes()).toEqual(["q1", null, null, "q1"])
  })

  test("sends nothing once the quote is left", () => {
    const { sync, quotes } = setup()
    sync.show(inputs)
    sync.leave()
    sync.send()

    expect(quotes()).toEqual(["q1"])
  })
})
