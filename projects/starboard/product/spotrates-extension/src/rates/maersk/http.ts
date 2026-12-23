const MAERSK_LOCATION_CONSUMER_KEY = "a4SRfoG21Lboikv9FeQNjVZoT5Xul6Aj"
const MAERSK_OFFER_CONSUMER_KEY = "4d3yfgADGPhccLLfl1w1QhefwCdhzcFj"

export type MaerskPageSession = {
  token: string
  customerCode: string
}

export function readMaerskPageSession(
  storage: Pick<Storage, "getItem"> = window.localStorage
): MaerskPageSession {
  const token =
    storage.getItem("[iam]id_token") ?? storage.getItem("frJwt") ?? null
  const customerCode = storage.getItem("customerCode")

  if (!token || !customerCode) {
    throw new Error("Sign in to Maersk to get rates.")
  }

  return { token, customerCode }
}

export async function maerskLocationFetch(url: string): Promise<Response> {
  return fetch(url, {
    headers: {
      Accept: "application/json",
      "Consumer-Key": MAERSK_LOCATION_CONSUMER_KEY,
    },
  })
}

export async function maerskOfferFetch(
  session: MaerskPageSession,
  body: unknown
): Promise<Response> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
    Authorization: `Bearer ${session.token}`,
    "Consumer-Key": MAERSK_OFFER_CONSUMER_KEY,
    "maersk-usi-authorization": `Bearer ${session.token}`,
  }
  const telemetry = readMaerskPageTelemetry()
  if (telemetry) {
    headers["Akamai-BM-Telemetry"] = telemetry
  }

  return fetch("https://api.maersk.com/productoffer/v3/oipo/productoffers", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  })
}

function readMaerskPageTelemetry(): string | null {
  const page = window as Window & {
    bmak?: { get_telemetry?: () => unknown }
  }
  const value = page.bmak?.get_telemetry?.()
  return typeof value === "string" && value.length > 0 ? value : null
}

export function todayPriceDate(now = new Date()): string {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, "0")
  const day = String(now.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function maerskCorrelationId(): string {
  return `VOBCID-${crypto.randomUUID().replaceAll("-", "")}`
}
