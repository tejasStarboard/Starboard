import type { CarrierId } from "@/carriers/catalog"
import { createGenericCarrierLoginExtension } from "@/carriers/login/generic"
import { maerskLoginExtension } from "@/carriers/login/maersk"
import { oneLoginExtension } from "@/carriers/login/one"
import { ooclLoginExtension } from "@/carriers/login/oocl"
import type { CarrierLoginExtension } from "@/carriers/login/types"

const LOGIN_EXTENSIONS: Record<CarrierId, CarrierLoginExtension> = {
  maersk: maerskLoginExtension,
  msc: createGenericCarrierLoginExtension("msc"),
  hapag: createGenericCarrierLoginExtension("hapag"),
  one: oneLoginExtension,
  oocl: ooclLoginExtension,
}

export function getCarrierLoginExtension(
  carrierId: CarrierId
): CarrierLoginExtension {
  return LOGIN_EXTENSIONS[carrierId]
}
