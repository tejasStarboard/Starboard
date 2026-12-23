export type ResolvedViaPort = {
  code: string | null
  name: string
}

function normalize(value: string): string {
  return value.trim().toLowerCase()
}

/** Lane vias in sailing order: origin via, then destination via. */
export function laneViaValues(
  originVia: string | null | undefined,
  destinationVia: string | null | undefined
): string[] {
  return [originVia, destinationVia]
    .map((value) => value?.trim() ?? "")
    .filter(Boolean)
}

export function sameViaPort(
  left: ResolvedViaPort,
  right: ResolvedViaPort
): boolean {
  if (left.code && right.code && left.code === right.code) return true
  const leftName = normalize(left.name)
  const rightName = normalize(right.name)
  if (leftName && leftName === rightName) return true
  if (left.code && normalize(left.code) === rightName) return true
  if (right.code && normalize(right.code) === leftName) return true
  return false
}

/** Same vias, in the same order. An empty lane route matches a direct sailing. */
export function spotRouteMatchesLane(
  laneVias: readonly ResolvedViaPort[],
  spotVias: readonly ResolvedViaPort[]
): boolean {
  if (laneVias.length !== spotVias.length) return false
  return laneVias.every((via, index) => sameViaPort(via, spotVias[index]!))
}

export function spotViaPorts(live: {
  viaPorts: readonly string[]
  viaPortCodes?: readonly (string | null)[]
}): ResolvedViaPort[] {
  return live.viaPorts.map((name, index) => ({
    name,
    code: live.viaPortCodes?.[index]?.trim() || null,
  }))
}
