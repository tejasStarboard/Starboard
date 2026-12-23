import type { ContainerLoad } from "@/quote/containers"
import { oneContainerPayload } from "@/rates/one/containers"
import { onePost, type OnePageSession } from "@/rates/one/http"
import type { OnePlace } from "@/rates/one/locations"
import { asArray, asRecord, asString } from "@/rates/read"

export type OneCommodityGroup = {
  commodityGroup: string
  exclude: Array<{ commodityCode: string; commodityName: string }>
  reeferType: string
}

export async function loadOneCommodityGroups(
  session: OnePageSession,
  input: {
    origin: OnePlace
    destination: OnePlace
    containers: ContainerLoad[]
    serviceScopeCode: string
    sessionId: string
  }
): Promise<OneCommodityGroup[]> {
  const payload = await onePost(session, "/quotation/commodity-groups", {
    originLoc: input.origin.code,
    destinationLoc: input.destination.code,
    originLocationType: "CY",
    destinationLocationType: "CY",
    containers: input.containers.map(oneContainerPayload),
    isSoc: false,
    isFoodGrade: false,
    includeSvcScopeCd: [input.serviceScopeCode],
    sessionId: input.sessionId,
    isInlandProcess: false,
  })

  const data = asRecord(payload)?.data ?? payload
  const groups = asArray(data).flatMap((item) => {
    const group = readGroup(item)
    return group ? [group] : []
  })
  if (groups.length === 0) {
    throw new Error("Could not get rates.")
  }
  return groups
}

function readGroup(value: unknown): OneCommodityGroup | null {
  const record = asRecord(value)
  const commodityGroup = asString(record?.commodityGroup)
  if (!record || !commodityGroup) {
    return null
  }

  return {
    commodityGroup,
    reeferType: asString(record.reeferType) ?? "",
    exclude: asArray(record.exclude).flatMap((item) => {
      if (typeof item === "string" && item.trim()) {
        return [{ commodityCode: item, commodityName: "" }]
      }
      const row = asRecord(item)
      const commodityCode = asString(row?.commodityCode)
      if (!commodityCode) {
        return []
      }
      return [
        {
          commodityCode,
          commodityName: asString(row?.commodityName) ?? "",
        },
      ]
    }),
  }
}
