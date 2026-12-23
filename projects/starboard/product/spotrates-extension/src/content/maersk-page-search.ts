import { isFclRateQuery } from "@/rates/fcl/validate"
import { searchMaerskRatesFromPage } from "@/rates/maersk/search"

const CHANNEL = "spotrates-maersk-rates"

window.addEventListener("message", (event: MessageEvent) => {
  if (event.source !== window) {
    return
  }

  const data = event.data as {
    channel?: unknown
    id?: unknown
    type?: unknown
    query?: unknown
    ok?: unknown
  }
  if (
    data?.channel !== CHANNEL ||
    typeof data.id !== "string" ||
    "ok" in data
  ) {
    return
  }

  if (data.type === "ready") {
    window.postMessage({ channel: CHANNEL, id: data.id, ok: true }, "*")
    return
  }

  if (!isFclRateQuery(data.query)) {
    window.postMessage(
      {
        channel: CHANNEL,
        id: data.id,
        ok: false,
        error: "Could not get rates.",
      },
      "*"
    )
    return
  }

  void searchMaerskRatesFromPage(data.query)
    .then((rates) => {
      window.postMessage(
        {
          channel: CHANNEL,
          id: data.id,
          ok: true,
          rates,
        },
        "*"
      )
    })
    .catch((caught: unknown) => {
      window.postMessage(
        {
          channel: CHANNEL,
          id: data.id,
          ok: false,
          error:
            caught instanceof Error ? caught.message : "Could not get rates.",
        },
        "*"
      )
    })
})
