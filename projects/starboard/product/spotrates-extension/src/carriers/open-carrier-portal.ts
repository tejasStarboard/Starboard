import { getCarrierById, type CarrierId } from "@/carriers/catalog"
import { isExtensionRuntime, sendExtensionMessage } from "@/chrome/runtime"

export async function openCarrierPortal(carrierId: CarrierId): Promise<void> {
  const portalUrl = getCarrierById(carrierId).portalUrl

  if (isExtensionRuntime()) {
    const response = await sendExtensionMessage({
      type: "OPEN_CARRIER_PORTAL",
      carrierId,
    })
    if (!response.ok) {
      throw new Error(response.error)
    }
    return
  }

  const opened = window.open(portalUrl, "_blank")
  if (!opened) {
    throw new Error("Could not open the carrier site.")
  }
  opened.opener = null
}
