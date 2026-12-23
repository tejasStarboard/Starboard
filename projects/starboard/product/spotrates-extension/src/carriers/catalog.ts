import type { FreightMode } from "@/carriers/modes"

export const CARRIERS = [
  {
    id: "maersk",
    name: "Maersk",
    portalUrl: "https://www.maersk.com/",
    hostSuffixes: ["maersk.com"],
    modes: ["fcl"],
  },
  {
    id: "msc",
    name: "MSC",
    portalUrl: "https://www.msc.com/",
    hostSuffixes: ["msc.com"],
    modes: ["fcl"],
  },
  {
    id: "hapag",
    name: "Hapag-Lloyd",
    portalUrl: "https://www.hapag-lloyd.com/",
    hostSuffixes: ["hapag-lloyd.com"],
    modes: ["fcl"],
  },
  {
    id: "one",
    name: "ONE",
    portalUrl: "https://www.one-line.com/one-ecom",
    hostSuffixes: ["one-line.com"],
    modes: ["fcl"],
  },
  {
    id: "oocl",
    name: "OOCL",
    portalUrl: "https://freightsmart.oocl.com/",
    hostSuffixes: ["oocl.com"],
    modes: ["fcl"],
  },
] as const satisfies ReadonlyArray<{
  id: string
  name: string
  portalUrl: string
  hostSuffixes: readonly string[]
  modes: readonly FreightMode[]
}>

export type CarrierId = (typeof CARRIERS)[number]["id"]
export type Carrier = (typeof CARRIERS)[number]

export function getCarrierById(id: CarrierId): Carrier {
  const carrier = CARRIERS.find((item) => item.id === id)
  if (!carrier) {
    throw new Error(`Unknown carrier: ${id}`)
  }
  return carrier
}

export function getCarrierByHostname(hostname: string): Carrier | null {
  const host = hostname.toLowerCase()
  return (
    CARRIERS.find((carrier) =>
      carrier.hostSuffixes.some(
        (suffix) => host === suffix || host.endsWith(`.${suffix}`)
      )
    ) ?? null
  )
}

export function isCarrierId(value: unknown): value is CarrierId {
  return CARRIERS.some((carrier) => carrier.id === value)
}

export function carriersForMode(mode: FreightMode): Carrier[] {
  return CARRIERS.filter((carrier) =>
    carrier.modes.some((carrierMode) => carrierMode === mode)
  )
}
