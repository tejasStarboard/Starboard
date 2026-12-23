import type { ExtensionMessage, ExtensionResponse } from "@/chrome/messages"

export function isExtensionRuntime(): boolean {
  return typeof chrome !== "undefined" && Boolean(chrome.runtime?.id)
}

export async function sendExtensionMessage(
  message: ExtensionMessage
): Promise<ExtensionResponse> {
  if (!isExtensionRuntime()) {
    return {
      ok: false,
      error: "Open Spot Rates in Chrome to continue.",
    }
  }

  return (await chrome.runtime.sendMessage(message)) as ExtensionResponse
}
