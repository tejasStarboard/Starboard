import {
  AirCargoDetails,
  LclCargoDetails,
  TruckingCargoDetails,
} from "@/components/lanes/cargo-details"
import { FclLoadDetails } from "@/components/lanes/fcl-load-details"
import { laneLoadKind } from "@/lib/freight/lanes"
import type { LaneDraftValues } from "@/lib/quote-form-schema"

export function LaneLoadSection({
  lane,
  disabled = false,
  onChange,
}: {
  lane: LaneDraftValues
  disabled?: boolean
  onChange: (lane: LaneDraftValues) => void
}) {
  const loadKind = laneLoadKind(lane.primaryServiceType)

  if (loadKind === "fcl") {
    return (
      <FclLoadDetails lane={lane} disabled={disabled} onChange={onChange} />
    )
  }
  if (loadKind === "air") {
    return (
      <AirCargoDetails lane={lane} disabled={disabled} onChange={onChange} />
    )
  }
  if (loadKind === "trucking") {
    return (
      <TruckingCargoDetails
        lane={lane}
        disabled={disabled}
        onChange={onChange}
      />
    )
  }
  return <LclCargoDetails lane={lane} disabled={disabled} onChange={onChange} />
}
