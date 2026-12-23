import { useCallback, useEffect, useMemo, useState } from "react"

import { CARRIERS, type CarrierId } from "@/carriers/catalog"
import type { CarrierLoginSnapshot } from "@/carriers/login/types"
import { openCarrierPortal } from "@/carriers/open-carrier-portal"
import {
  markCarrierSignedOut,
  readCarrierLogins,
} from "@/carriers/session-store"
import { isExtensionRuntime, sendExtensionMessage } from "@/chrome/runtime"
import { toastCaught, toastError } from "@/toast"

export type CarrierSessionStatus = "signed_in" | "sign_in"

export type CarrierSession = {
  id: CarrierId
  name: string
  status: CarrierSessionStatus
  lastLoginAt: string | null
}

type CarrierLoginState = Partial<Record<CarrierId, CarrierLoginSnapshot>>

export function useCarrierSessions() {
  const inExtension = isExtensionRuntime()
  const [logins, setLogins] = useState<CarrierLoginState>({})
  const [busy, setBusy] = useState(false)
  const [ready, setReady] = useState(false)
  const [checking, setChecking] = useState(true)

  const refresh = useCallback(async () => {
    setLogins(await readSessionLogins(inExtension))
  }, [inExtension])

  useEffect(() => {
    let cancelled = false

    async function load() {
      setChecking(true)
      try {
        const next = await readSessionLogins(inExtension)
        if (!cancelled) {
          setLogins(next)
        }
      } catch (caught: unknown) {
        if (!cancelled) {
          toastCaught(caught, "Could not check logins.")
        }
      } finally {
        if (!cancelled) {
          setReady(true)
          setChecking(false)
        }
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [inExtension])

  const carriers = useMemo<CarrierSession[]>(
    () =>
      CARRIERS.map((carrier) => {
        const login = logins[carrier.id]
        const lastLoginAt = login?.lastLoginAt ?? null
        const signedIn = login?.signedIn ?? Boolean(lastLoginAt)
        return {
          id: carrier.id,
          name: carrier.name,
          status: signedIn ? "signed_in" : "sign_in",
          lastLoginAt,
        }
      }),
    [logins]
  )

  async function reload() {
    setBusy(true)
    setChecking(true)
    try {
      await refresh()
    } catch (caught: unknown) {
      toastCaught(caught, "Could not check logins.")
    } finally {
      setBusy(false)
      setChecking(false)
    }
  }

  async function openCarriers(carrierIds: CarrierId[]) {
    setBusy(true)

    try {
      for (const carrierId of carrierIds) {
        await openCarrierPortal(carrierId)
      }
      await refresh()
    } catch (caught: unknown) {
      toastCaught(caught, "Could not open the carrier site.")
    } finally {
      setBusy(false)
    }
  }

  async function signOutCarriers(carrierIds: CarrierId[]) {
    setBusy(true)

    try {
      for (const carrierId of carrierIds) {
        if (inExtension) {
          const response = await sendExtensionMessage({
            type: "REVOKE_CARRIER_SESSION",
            carrierId,
          })
          if (!response.ok) {
            toastError(response.error)
            return
          }
        }

        await markCarrierSignedOut(carrierId)
      }

      await refresh()
    } catch (caught: unknown) {
      toastCaught(caught, "Could not sign out.")
    } finally {
      setBusy(false)
    }
  }

  const hasSignedInCarrier = carriers.some(
    (carrier) => carrier.status === "signed_in"
  )

  return {
    inExtension,
    carriers,
    hasSignedInCarrier,
    busy,
    ready,
    checking,
    refresh,
    reload,
    openCarriers,
    signOutCarriers,
  }
}

async function readSessionLogins(
  inExtension: boolean
): Promise<CarrierLoginState> {
  if (!inExtension) {
    return snapshotsFromStoredLogins(await readCarrierLogins())
  }

  const response = await sendExtensionMessage({ type: "GET_CARRIER_LOGINS" })
  if (!response.ok) {
    throw new Error(response.error)
  }

  if (!("logins" in response)) {
    throw new Error("Could not check logins.")
  }

  return response.logins
}

function snapshotsFromStoredLogins(
  logins: Awaited<ReturnType<typeof readCarrierLogins>>
): CarrierLoginState {
  const snapshots: CarrierLoginState = {}
  for (const carrier of CARRIERS) {
    const lastLoginAt = logins[carrier.id] ?? null
    if (lastLoginAt) {
      snapshots[carrier.id] = { signedIn: true, lastLoginAt }
    }
  }
  return snapshots
}
