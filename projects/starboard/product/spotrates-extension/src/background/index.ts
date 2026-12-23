import { handleMessage } from "@/background/handle-message"
import { listenForQuotePage } from "@/background/quote-page-link"
import { isExtensionMessage, type ExtensionResponse } from "@/chrome/messages"

listenForQuotePage()

chrome.runtime.onInstalled.addListener(() => {
  void chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })
})

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!isExtensionMessage(message)) {
    return undefined
  }

  void handleMessage(message)
    .then(sendResponse)
    .catch((error: unknown) => {
      const response: ExtensionResponse = {
        ok: false,
        error: error instanceof Error ? error.message : "Unknown error",
      }
      sendResponse(response)
    })

  return true
})
