import type {
  SpotExtensionMessage,
  SpotPageMessage,
} from "@workspace/quotes/spot-link"
import { describe, expect, test } from "vite-plus/test"

import { spotLaneKey } from "./spot-rate-search"
import { spotRatesError, spotRatesSummary } from "./spot-rate-state"
import { createSpotSearchStore, runFor } from "./spot-search-store"

const quote = { id: "q1", label: "1GGDRU" }
const lane = {
  origin: "CNSHA",
  destination: "USLAX",
  containers: [{ containerType: "40HC", qty: 1, weightKg: "" }],
}

function setup() {
  const links: Array<{
    sent: SpotPageMessage[]
    closed: boolean
    say: (message: SpotExtensionMessage) => void
    hangUp: () => void
  }> = []
  const store = createSpotSearchStore({
    openLink: ({ onMessage, onClose }) => {
      const link = {
        sent: [] as SpotPageMessage[],
        closed: false,
        say: onMessage,
        hangUp: onClose,
      }
      links.push(link)
      return {
        send: (message) => link.sent.push(message),
        close: () => {
          link.closed = true
        },
      }
    },
    buildSearch: async (_lane, etd) => ({
      search: {
        originCode: "CNSHA",
        destinationCode: "USLAX",
        containers: [{ containerType: "40HC", qty: 1, weightKg: 10000 }],
        etd,
      },
    }),
  })
  const summary = () => {
    const run = store.getSnapshot().run
    return run ? spotRatesSummary(run.state) : null
  }
  const error = () => {
    const run = store.getSnapshot().run
    return run ? spotRatesError(run.state) : null
  }
  return { store, links, summary, error }
}

const carriers: SpotExtensionMessage = {
  type: "carriers",
  searching: [
    { id: "maersk", name: "Maersk" },
    { id: "one", name: "ONE" },
  ],
  signedOut: [{ id: "oocl", name: "OOCL" }],
}

describe("spot search store", () => {
  test("follows one search from asking to done", async () => {
    const { store, links, summary } = setup()
    await store.search(quote, lane, "2026-12-23")
    expect(links[0]?.sent[0]?.type).toBe("search")
    expect(summary()).toBe("Searching")

    links[0]?.say(carriers)
    expect(summary()).toBe("0 of 2 carriers")
    links[0]?.say({ type: "rates", carrierId: "one", rates: [] })
    expect(summary()).toBe("1 of 2 carriers")
    links[0]?.say({ type: "failed", carrierId: "maersk", message: "No." })
    links[0]?.say({ type: "done" })

    expect(summary()).toBe("No rates")
    expect(links[0]?.closed).toBe(true)
    expect(store.getSnapshot().departures.get("q1")).toBe("2026-12-23")
  })

  test("a new search replaces the old one", async () => {
    const { store, links, summary } = setup()
    await store.search(quote, lane)
    await store.search({ id: "q2", label: "YWVB2N" }, lane)

    expect(links[0]?.closed).toBe(true)
    links[0]?.say(carriers)
    expect(summary()).toBe("Searching")
    expect(store.getSnapshot().run?.quote.id).toBe("q2")
  })

  test("shows a search only for the quote and lane it was for", async () => {
    const { store } = setup()
    await store.search(quote, lane)
    const shown = (quoteId: string, onScreen: typeof lane) =>
      runFor(store.getSnapshot(), quoteId, spotLaneKey(onScreen))

    expect(shown("q1", lane)?.quote.id).toBe("q1")
    expect(shown("q2", lane)).toBeNull()
    expect(shown("q1", { ...lane, destination: "NLRTM" })).toBeNull()
  })

  test("switching off forgets only that quote's search", async () => {
    const { store, links } = setup()
    store.setOn("q1", true)
    store.setOn("q2", true)
    await store.search(quote, lane)

    store.setOn("q2", false)
    expect(store.getSnapshot().run?.quote.id).toBe("q1")

    store.setOn("q1", false)
    expect(store.getSnapshot().run).toBeNull()
    expect(links[0]?.closed).toBe(true)
  })

  test("marks an error when no extension answers", async () => {
    const { store, links, summary, error } = setup()
    await store.search(quote, lane)
    links[0]?.hangUp()

    expect(summary()).toBeNull()
    expect(error()).toContain("extension")
  })

  test("marks an error when every carrier is signed out", async () => {
    const { store, links, summary, error } = setup()
    await store.search(quote, lane)
    links[0]?.say({
      type: "carriers",
      searching: [],
      signedOut: [{ id: "oocl", name: "OOCL" }],
    })
    expect(error()).toBeNull()
    links[0]?.say({ type: "done" })

    expect(summary()).toBeNull()
    expect(error()).toContain("Sign in")
  })
})
