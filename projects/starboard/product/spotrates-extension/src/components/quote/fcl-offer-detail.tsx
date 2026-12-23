import {
  FclChargeTable,
  FclSpotFeeTable,
} from "@/components/quote/fcl-charge-table"
import { FclRouteHover } from "@/components/quote/fcl-route-hover"
import type { FclFreeTime, FclRateOffer } from "@/rates/fcl/types"
import { formatRateDateTime, formatTransit } from "@/rates/format"

export function FclOfferDetail({ offer }: { offer: FclRateOffer }) {
  return (
    <div className="flex flex-col gap-3 text-xs">
      <section className="flex flex-col gap-1">
        <h3 className="font-medium">Route</h3>
        <FclRouteHover offer={offer} />
      </section>

      <section className="flex flex-col gap-1">
        <h3 className="font-medium">Cutoffs and dates</h3>
        <DetailRow
          label="Departure"
          value={formatRateDateTime(offer.dates.departure)}
        />
        <DetailRow
          label="Arrival"
          value={formatRateDateTime(offer.dates.arrival)}
        />
        <DetailRow
          label="Transit"
          value={formatTransit(offer.dates.transitMinutes)}
        />
        {offer.dates.deadlines.map((deadline) => (
          <DetailRow
            key={`${deadline.name}-${deadline.at}`}
            label={deadline.name}
            value={formatRateDateTime(deadline.at)}
          />
        ))}
      </section>

      {(offer.vessel.name || offer.vessel.voyageNumber) && (
        <section className="flex flex-col gap-1">
          <h3 className="font-medium">Vessel</h3>
          {vesselFacts(offer).map(([label, value]) =>
            value ? <DetailRow key={label} label={label} value={value} /> : null
          )}
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h3 className="font-medium">Charges</h3>
        <FclChargeTable offer={offer} />
      </section>

      {offer.spotFees.length > 0 ? (
        <section className="flex flex-col gap-2">
          <h3 className="font-medium">Spot fees</h3>
          <FclSpotFeeTable fees={offer.spotFees} />
        </section>
      ) : null}

      {offer.freeDays.length > 0 ? (
        <section className="flex flex-col gap-1">
          <h3 className="font-medium">Free time</h3>
          {offer.freeDays.map((item, index) => (
            <DetailRow
              key={`${item.bound}-${item.kind}-${item.containerType ?? "all"}-${index}`}
              label={freeTimeLabel(item)}
              value={freeTimeValue(item)}
            />
          ))}
        </section>
      ) : null}
    </div>
  )
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right">{value}</span>
    </div>
  )
}

function vesselFacts({ vessel }: FclRateOffer) {
  return [
    ["Name", vessel.name],
    ["Voyage", vessel.voyageNumber],
    ["Service", vessel.serviceCode],
    ["IMO", vessel.imoNumber],
    ["Flag", vessel.flagCode],
  ] as const
}

function freeTimeLabel(item: FclFreeTime): string {
  const bound = item.bound === "origin" ? "Origin" : "Destination"
  const equipment = item.containerType ? ` ${item.containerType}` : ""
  return `${bound}${equipment} ${item.kind}`
}

function freeTimeValue(item: FclFreeTime): string {
  const extra =
    item.extraDays !== null ? `, then ${item.extraDays} extra days` : ""
  const start = item.startEvent ? ` after ${item.startEvent}` : ""
  return `${item.days} days${extra}${start}`
}
