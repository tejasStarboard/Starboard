import type { LaneDraftForm } from "@/components/lanes/lane-form"
import { LaneLoadSection } from "@/components/lanes/lane-load-section"
import { LaneRouteSection } from "@/components/lanes/lane-route-section"
import type { LaneDraftValues } from "@/lib/quote-form-schema"

type LanePanelProps = {
  lane: LaneDraftValues
  form?: LaneDraftForm
  disabled?: boolean
  onChange: (lane: LaneDraftValues) => void
}

export function LanePanel({
  lane,
  form,
  disabled = false,
  onChange,
}: LanePanelProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 border p-4">
        <LaneRouteSection
          lane={lane}
          form={form}
          disabled={disabled}
          onChange={onChange}
        />
        <div className="border-t pt-4">
          <LaneLoadSection
            lane={lane}
            disabled={disabled}
            onChange={onChange}
          />
        </div>
      </div>
    </div>
  )
}
