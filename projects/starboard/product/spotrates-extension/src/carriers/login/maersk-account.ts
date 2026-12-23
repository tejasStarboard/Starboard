import {
  SIGNED_OUT_LOGIN,
  type CarrierLoginSnapshot,
} from "@/carriers/login/types"

const MAERSK_ACCOUNT_URL =
  "https://api.maersk.com/customer-identity/customer/manage/public-data"
const MAERSK_WEB_CONSUMER_KEY = "p7otAuMCONNiEre96X0anfs2hgGkAwLw"

export async function checkMaerskAccountSession(
  storage: Pick<Storage, "getItem">,
  localLogin: CarrierLoginSnapshot
): Promise<CarrierLoginSnapshot> {
  const token =
    storage.getItem("[iam]id_token") ?? storage.getItem("frJwt") ?? null
  const customerCode = storage.getItem("customerCode")

  if (!token || !customerCode) {
    return localLogin.signedIn ? localLogin : SIGNED_OUT_LOGIN
  }

  try {
    const url = `${MAERSK_ACCOUNT_URL}?customerCode=${encodeURIComponent(customerCode)}`
    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
        Authorization: token,
        "Consumer-Key": MAERSK_WEB_CONSUMER_KEY,
      },
    })

    if (response.ok) {
      return {
        signedIn: true,
        lastLoginAt: localLogin.lastLoginAt,
      }
    }

    if (response.status === 401 || response.status === 403) {
      return SIGNED_OUT_LOGIN
    }

    return localLogin
  } catch {
    return localLogin
  }
}
