import { useMutation, useQueryClient } from "@tanstack/react-query"
import {
  readFreightRateRequestDetails,
  type CrmRateRequestRecord,
  type FreightCapabilityService,
} from "@workspace/crm"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { QUIET_CONTROL, quietFieldEvents } from "@workspace/ui/lib/quiet-field"
import { toast } from "@workspace/shell-kit"
import { useState } from "react"

import { CustomerCombobox } from "@/components/shared/customer-combobox"
import { QuietRow } from "@/components/shared/quiet-row"
import {
  applyQuoteRateRequest,
  createQuoteRateRequest,
  logRateRequestCall,
  receiveQuoteRateRequest,
  type AppliedRateOption,
} from "@/lib/crm-accounts-api"
import { quoteKeys } from "@/lib/quote-query-keys"

const SERVICE_COPY: Record<
  FreightCapabilityService,
  { title: string; hint: string }
> = {
  carriage: {
    title: "Carriage",
    hint: "Buy the main haul from a carrier that serves this lane and mode.",
  },
  origin: {
    title: "Origin",
    hint: "Buy origin services from an origin agent that covers this origin.",
  },
  destination: {
    title: "Destination",
    hint: "Buy destination services from a destination agent that covers this destination.",
  },
}

export function QuoteRateBuySection({
  quoteId,
  service,
  origin,
  destination,
  mode,
  vendors,
  requests,
  disabled,
  onApply,
}: {
  quoteId: string
  service: FreightCapabilityService
  origin: string | null
  destination: string | null
  mode: string | null
  vendors: Array<{ value: string; label: string }>
  requests: CrmRateRequestRecord[]
  disabled?: boolean
  onApply: (option: AppliedRateOption) => void
}) {
  const queryClient = useQueryClient()
  const [vendorId, setVendorId] = useState("")
  const [buyAmount, setBuyAmount] = useState("")
  const copy = SERVICE_COPY[service]
  const sectionRequests = requests.filter(
    (item) => readFreightRateRequestDetails(item.details).service === service
  )

  const create = useMutation({
    mutationFn: () =>
      createQuoteRateRequest({
        name: `${copy.title}: ${origin ?? "Origin"} to ${destination ?? "Destination"}`,
        accountId: vendorId || null,
        quoteId,
        status: "requested",
        details: { origin, destination, mode, service },
      }),
    onSuccess: async () => {
      setVendorId("")
      await queryClient.invalidateQueries({
        queryKey: quoteKeys.rateRequests(quoteId),
      })
      toast.success(`${copy.title} request created`)
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Could not create rate request"
      )
    },
  })

  const receive = useMutation({
    mutationFn: (id: string) => receiveQuoteRateRequest(id, buyAmount.trim()),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: quoteKeys.rateRequests(quoteId),
      })
      toast.success("Buy rate received")
    },
  })

  const logCall = useMutation({
    mutationFn: (id: string) => logRateRequestCall(id),
    onSuccess: () => {
      toast.success("Call logged")
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Could not log call")
    },
  })

  const apply = useMutation({
    mutationFn: (id: string) => applyQuoteRateRequest(id, quoteId),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({
        queryKey: quoteKeys.rateRequests(quoteId),
      })
      onApply(result.option)
      toast.success("Sourced rate added to this lane")
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Could not apply rate"
      )
    },
  })

  return (
    <section className="flex flex-col gap-3 border p-3">
      <h3 className="text-sm font-medium">{copy.title}</h3>
      <p className="text-sm text-muted-foreground">{copy.hint}</p>
      <QuietRow label="Vendor">
        <CustomerCombobox
          value={vendorId}
          options={vendors}
          placeholder="Set vendor"
          aria-label={`${copy.title} vendor`}
          className="w-full"
          disabled={disabled}
          onValueChange={setVendorId}
        />
      </QuietRow>
      <Button
        size="sm"
        variant="outline"
        disabled={disabled || create.isPending || !vendorId}
        onClick={() => create.mutate()}
      >
        Request {copy.title.toLowerCase()} buy
      </Button>
      <div className="flex flex-col gap-2">
        {sectionRequests.map((item) => {
          const details = readFreightRateRequestDetails(item.details)
          return (
            <div key={item.id} className="flex flex-col gap-2 border p-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm">{item.name}</span>
                <span className="text-xs text-muted-foreground">
                  {item.status}
                </span>
              </div>
              <div className="flex justify-between gap-2 text-xs text-muted-foreground">
                <span className="truncate">
                  {details.vendorNameSnapshot || "Vendor"}
                </span>
                <span className="tabular-nums">
                  {details.buyAmount || "No buy rate yet"}
                </span>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={disabled || logCall.isPending}
                onClick={() => logCall.mutate(item.id)}
              >
                Log call
              </Button>
              {item.status !== "received" && item.status !== "applied" ? (
                <div className="flex gap-2">
                  <Input
                    value={buyAmount}
                    placeholder="Set buy amount"
                    className={QUIET_CONTROL}
                    {...quietFieldEvents}
                    aria-label={`${copy.title} received buy amount`}
                    disabled={disabled}
                    onChange={(event) => setBuyAmount(event.target.value)}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={disabled || !buyAmount.trim()}
                    onClick={() => receive.mutate(item.id)}
                  >
                    Receive
                  </Button>
                </div>
              ) : null}
              {item.status === "received" || item.status === "applied" ? (
                <Button
                  size="sm"
                  disabled={disabled || apply.isPending}
                  onClick={() => apply.mutate(item.id)}
                >
                  Apply to lane
                </Button>
              ) : null}
            </div>
          )
        })}
      </div>
    </section>
  )
}
