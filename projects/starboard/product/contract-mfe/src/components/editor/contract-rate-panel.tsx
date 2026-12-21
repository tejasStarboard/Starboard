import {
  isFreightRateActive,
  type FreightContractRate,
} from "@workspace/contract"
import { Input } from "@workspace/ui/components/input"

import { ContractChargeList } from "@/components/editor/contract-charge-list"
import { ContractEquipmentList } from "@/components/editor/contract-equipment-list"
import { ContractLaneRoute } from "@/components/editor/contract-lane-route"
import { parseTransitDays } from "@/lib/contract-rate"

export function ContractRatePanel({
  rate,
  mode,
  currency,
  contractActive,
  onChange,
}: {
  rate: FreightContractRate | null
  mode: string
  currency: string
  contractActive: boolean
  onChange: (rate: FreightContractRate) => void
}) {
  if (!rate) return null

  function patch(next: Partial<FreightContractRate>) {
    onChange({ ...rate!, ...next })
  }

  const muted = !contractActive || !isFreightRateActive(rate)

  return (
    <section
      className={
        muted
          ? "flex flex-col gap-5 text-muted-foreground [&_[data-slot=select-trigger]]:text-muted-foreground [&_h3]:text-muted-foreground [&_input]:text-muted-foreground [&_label]:text-muted-foreground"
          : "flex flex-col gap-5"
      }
    >
      <ContractLaneRoute rate={rate} onChange={onChange} />
      <div className="grid min-h-9 grid-cols-1 items-center gap-1 py-1 sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:gap-3">
        <span className="text-xs text-muted-foreground">Transit</span>
        <div className="flex min-w-0 items-center gap-2">
          <Input
            id={`lane-transit-min-${rate.id}`}
            className="w-16"
            inputMode="numeric"
            aria-label="Transit min"
            value={rate.transitDaysMin ?? ""}
            onChange={(event) =>
              patch({ transitDaysMin: parseTransitDays(event.target.value) })
            }
          />
          <span className="text-muted-foreground">–</span>
          <Input
            id={`lane-transit-max-${rate.id}`}
            className="w-16"
            inputMode="numeric"
            aria-label="Transit max"
            value={rate.transitDaysMax ?? ""}
            onChange={(event) =>
              patch({ transitDaysMax: parseTransitDays(event.target.value) })
            }
          />
          <span className="shrink-0 text-xs text-muted-foreground">days</span>
        </div>
      </div>
      <ContractEquipmentList
        rate={rate}
        mode={mode}
        currency={currency}
        onChange={onChange}
      />
      <ContractChargeList
        rate={rate}
        mode={mode}
        currency={currency}
        onChange={onChange}
      />
    </section>
  )
}
