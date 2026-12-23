import type { CarrierId } from "@/carriers/catalog"
import {
  decodeJwtPayload,
  isUnexpiredJwt,
  latestIso,
  readJwtLoginTime,
} from "@/carriers/login/jwt"
import {
  defineCarrierLoginExtension,
  type CarrierLoginExtension,
  type CarrierLoginSnapshot,
} from "@/carriers/login/types"

export function createGenericCarrierLoginExtension(
  id: CarrierId
): CarrierLoginExtension {
  return defineCarrierLoginExtension({
    id,
    logoutUrl: null,
    readLoginFromPage: readJwtLoginFromPage,
    clearLoginFromPage: () => undefined,
    isSignedInFromCookies: () => false,
  })
}

export function readJwtLoginFromPage(): CarrierLoginSnapshot {
  return mergeLoginSnapshots(
    parseJwtLoginFromStorage(window.localStorage),
    parseJwtLoginFromStorage(window.sessionStorage)
  )
}

function mergeLoginSnapshots(
  left: CarrierLoginSnapshot,
  right: CarrierLoginSnapshot
): CarrierLoginSnapshot {
  const signedIn = left.signedIn || right.signedIn
  return {
    signedIn,
    lastLoginAt: signedIn
      ? latestIso(left.lastLoginAt, right.lastLoginAt)
      : null,
  }
}

function parseJwtLoginFromStorage(
  storage: Storage,
  now = Date.now()
): CarrierLoginSnapshot {
  let signedIn = false
  let lastLoginAt: string | null = null

  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index)
    if (!key) {
      continue
    }

    const token = storage.getItem(key)
    if (!token?.startsWith("eyJ")) {
      continue
    }

    const payload = decodeJwtPayload(token)
    if (!isUnexpiredJwt(payload, now)) {
      continue
    }

    const loginAt = readJwtLoginTime(payload)
    if (!loginAt) {
      continue
    }

    signedIn = true
    lastLoginAt = latestIso(lastLoginAt, loginAt)
  }

  return { signedIn, lastLoginAt: signedIn ? lastLoginAt : null }
}
