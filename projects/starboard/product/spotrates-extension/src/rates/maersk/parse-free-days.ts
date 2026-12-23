import type { FclFreeTime } from "@/rates/fcl/types"
import { starboardContainerType } from "@/rates/maersk/containers"
import { asArray, asNumber, asRecord, asString } from "@/rates/read"

export function readMaerskFreeDays(
  value: unknown,
  placeName = "Destination"
): FclFreeTime[] {
  return asArray(value).flatMap((item) => {
    const record = asRecord(item)
    const days = asNumber(record?.freetimeGrantInDays)
    if (!record || days === null) {
      return []
    }

    return [
      {
        bound: "destination",
        placeName,
        kind: asString(record.chargeType) ?? "Free time",
        days,
        extraDays: null,
        startEvent: asString(record.freetimeStartEvent),
        containerType: starboardContainerType(
          asString(record.containerSizeType)
        ),
      },
    ]
  })
}
