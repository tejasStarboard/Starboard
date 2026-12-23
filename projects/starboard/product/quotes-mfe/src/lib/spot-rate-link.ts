import {
  SPOT_EXTENSION_ID,
  SPOT_LINK_PORT,
  spotExtensionMessageSchema,
  type SpotExtensionMessage,
  type SpotPageMessage,
} from "@workspace/quotes/spot-link"

type ExtensionPort = {
  postMessage(message: SpotPageMessage): void
  disconnect(): void
  onMessage: { addListener(listener: (message: unknown) => void): void }
  onDisconnect: { addListener(listener: () => void): void }
}

/** What Chrome gives a page that an installed extension allows to connect. */
type ChromeRuntime = {
  connect?: (id: string, info: { name: string }) => ExtensionPort
  lastError?: unknown
}

export type SpotLink = {
  send(message: SpotPageMessage): void
  close(): void
}

const PING_MS = 20_000

/**
 * A private channel to the Spot Rates extension. Returns `null` when the page
 * cannot reach any extension. `onClose` runs if the other side hangs up.
 */
export function openSpotLink(handlers: {
  onMessage: (message: SpotExtensionMessage) => void
  onClose: () => void
}): SpotLink | null {
  const runtime = (window as { chrome?: { runtime?: ChromeRuntime } }).chrome
    ?.runtime
  if (!runtime?.connect) return null

  const port = runtime.connect(SPOT_EXTENSION_ID, { name: SPOT_LINK_PORT })
  const ping = window.setInterval(
    () => port.postMessage({ type: "ping" }),
    PING_MS
  )
  port.onMessage.addListener((raw) => {
    const message = spotExtensionMessageSchema.safeParse(raw).data
    if (message) handlers.onMessage(message)
  })
  port.onDisconnect.addListener(() => {
    window.clearInterval(ping)
    // Reading it stops Chrome logging a missing extension as an error.
    Reflect.get(runtime, "lastError")
    handlers.onClose()
  })

  return {
    send: (message) => port.postMessage(message),
    close: () => {
      window.clearInterval(ping)
      port.disconnect()
    },
  }
}

/** `missing` when no extension answers, `failed` when Chrome refuses. */
export function openSpotPanel(): Promise<"opened" | "failed" | "missing"> {
  return new Promise((resolve) => {
    const link = openSpotLink({
      onMessage: (message) => {
        if (message.type !== "panel") return
        resolve(message.opened ? "opened" : "failed")
        link?.close()
      },
      onClose: () => resolve("missing"),
    })
    if (!link) {
      resolve("missing")
      return
    }
    link.send({ type: "open-panel" })
  })
}
