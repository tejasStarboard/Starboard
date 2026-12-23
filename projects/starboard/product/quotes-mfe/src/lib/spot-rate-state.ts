import type {
  SpotExtensionMessage,
  SpotRate,
} from "@workspace/quotes/spot-link"

export type SpotCarrierStatus = {
  id: string
  name: string
  state: "searching" | "found" | "failed" | "signed-out"
  count: number
  message: string | null
}

export type SpotRatesState = {
  status: "idle" | "searching" | "done"
  carriers: SpotCarrierStatus[]
  rates: SpotRate[]
  /** Why nothing could be searched. */
  problem: string | null
}

/** Shown with the store's name linked; see `SpotErrorText`. */
export const NO_EXTENSION =
  "Add the Spot Rates extension from the Chrome Web Store, then try again."

export const IDLE_SPOT_RATES: SpotRatesState = {
  status: "idle",
  carriers: [],
  rates: [],
  problem: null,
}

/** Why a finished search got nothing; `null` while it runs or if it worked. */
export function spotRatesError(state: SpotRatesState): string | null {
  if (state.status !== "done" || state.rates.length > 0) return null
  if (state.problem) return state.problem
  if (state.carriers.length === 0) return null
  const asked = state.carriers.filter((item) => item.state !== "signed-out")
  if (asked.length === 0) return "Sign in to a carrier in the extension."
  if (asked.every((item) => item.state === "failed")) {
    return "The search failed. Check your carriers in the extension."
  }
  return null
}

/** The one short fact the status bar shows beside a search that has no error. */
export function spotRatesSummary(state: SpotRatesState): string | null {
  if (state.status === "idle" || spotRatesError(state)) return null
  if (state.status === "searching") {
    const asked = state.carriers.filter((item) => item.state !== "signed-out")
    if (asked.length === 0) return "Searching"
    const finished = asked.filter((item) => item.state !== "searching")
    return `${finished.length} of ${asked.length} carriers`
  }
  const count = state.rates.length
  if (count === 0) return "No rates"
  return `${count} rate${count === 1 ? "" : "s"}`
}

export function stoppedSpotRates(
  state: SpotRatesState,
  problem: string
): SpotRatesState {
  return {
    ...state,
    status: "done",
    problem,
    carriers: state.carriers.filter((carrier) => carrier.state !== "searching"),
  }
}

export function applySpotMessage(
  state: SpotRatesState,
  message: SpotExtensionMessage
): SpotRatesState {
  switch (message.type) {
    case "carriers": {
      const status = (state: SpotCarrierStatus["state"]) => {
        return (carrier: { id: string; name: string }) => ({
          ...carrier,
          state,
          count: 0,
          message: null,
        })
      }
      return {
        ...state,
        carriers: [
          ...message.searching.map(status("searching")),
          ...message.signedOut.map(status("signed-out")),
        ],
      }
    }
    case "rates":
      return {
        ...state,
        rates: [...state.rates, ...message.rates],
        carriers: state.carriers.map((carrier) =>
          carrier.id === message.carrierId
            ? { ...carrier, state: "found", count: message.rates.length }
            : carrier
        ),
      }
    case "failed":
      if (message.carrierId === null) {
        return stoppedSpotRates(state, message.message)
      }
      return {
        ...state,
        carriers: state.carriers.map((carrier) =>
          carrier.id === message.carrierId
            ? { ...carrier, state: "failed", message: message.message }
            : carrier
        ),
      }
    case "done":
      return { ...state, status: "done" }
    // Neither is about the carriers being searched.
    case "panel":
    case "enable-spot":
      return state
  }
}
