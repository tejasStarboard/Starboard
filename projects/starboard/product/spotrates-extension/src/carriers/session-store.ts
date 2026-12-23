import { CARRIERS, type CarrierId } from "@/carriers/catalog"
import { isExtensionRuntime } from "@/chrome/runtime"

const STORAGE_KEY = "spotrates.carrier-logins"

export type CarrierLoginMap = Partial<Record<CarrierId, string>>

export function formatLastLogin(iso: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso))
}

export async function readCarrierLogins(): Promise<CarrierLoginMap> {
  const raw = await readStorage()
  return parseLoginMap(raw)
}

export async function markCarrierSignedIn(
  carrierId: CarrierId,
  at = new Date()
): Promise<CarrierLoginMap> {
  const next = { ...(await readCarrierLogins()), [carrierId]: at.toISOString() }
  await writeStorage(next)
  return next
}

export async function markCarrierSignedOut(
  carrierId: CarrierId
): Promise<CarrierLoginMap> {
  const next = { ...(await readCarrierLogins()) }
  delete next[carrierId]
  await writeStorage(next)
  return next
}

async function readStorage(): Promise<unknown> {
  if (isExtensionRuntime()) {
    const stored = await chrome.storage.local.get(STORAGE_KEY)
    return stored[STORAGE_KEY]
  }

  const raw = window.localStorage.getItem(STORAGE_KEY)
  return raw ? JSON.parse(raw) : null
}

async function writeStorage(logins: CarrierLoginMap): Promise<void> {
  if (isExtensionRuntime()) {
    await chrome.storage.local.set({ [STORAGE_KEY]: logins })
    return
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(logins))
}

function parseLoginMap(value: unknown): CarrierLoginMap {
  if (!value || typeof value !== "object") {
    return {}
  }

  const record = value as Record<string, unknown>
  const logins: CarrierLoginMap = {}
  for (const carrier of CARRIERS) {
    const lastLoginAt = record[carrier.id]
    if (
      typeof lastLoginAt === "string" &&
      !Number.isNaN(Date.parse(lastLoginAt))
    ) {
      logins[carrier.id] = lastLoginAt
    }
  }
  return logins
}
