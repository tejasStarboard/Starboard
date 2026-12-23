import { PencilIcon, TrashIcon } from "@phosphor-icons/react"
import {
  isFreightRateActive,
  type FreightContractRate,
} from "@workspace/contract"
import { Button } from "@workspace/ui/components/button"
import {
  ButtonGroup,
  ButtonGroupSeparator,
} from "@workspace/ui/components/button-group"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Separator } from "@workspace/ui/components/separator"
import { Switch } from "@workspace/ui/components/switch"
import { useEffect, useState } from "react"

import { ContractLaneView } from "@/components/editor/contract-lane-view"
import { ContractRatePanel } from "@/components/editor/contract-rate-panel"
import { routeLabel, transitLabel } from "@/lib/contract-rate"

export function ContractLaneDialog({
  open,
  rate,
  currency,
  mode,
  contractActive,
  startEditing = false,
  onOpenChange,
  onChange,
  onRemove,
}: {
  open: boolean
  rate: FreightContractRate | null
  currency: string
  mode: string
  contractActive: boolean
  startEditing?: boolean
  onOpenChange: (open: boolean) => void
  onChange: (rate: FreightContractRate) => void
  onRemove: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<FreightContractRate | null>(null)
  const shown = editing && draft ? draft : rate
  const active = shown ? isFreightRateActive(shown) : true
  const muted = !contractActive || !active

  useEffect(() => {
    if (!open || !rate) {
      setEditing(false)
      setDraft(null)
      return
    }
    if (startEditing) {
      setDraft(cloneRate(rate))
      setEditing(true)
      return
    }
    setEditing(false)
    setDraft(null)
  }, [open, rate?.id, startEditing])

  function beginEdit() {
    if (!rate) return
    setDraft(cloneRate(rate))
    setEditing(true)
  }

  function cancelEdit() {
    setDraft(null)
    setEditing(false)
  }

  function commitEdit() {
    if (draft) {
      onChange({
        ...draft,
        viaPorts: draft.viaPorts.map((port) => port.trim()).filter(Boolean),
      })
    }
    setDraft(null)
    setEditing(false)
  }

  return (
    <Dialog open={open && Boolean(rate)} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <DialogHeader className="shrink-0 flex-row items-start justify-between gap-3 p-4 pr-12">
          <div className="flex min-w-0 flex-col gap-1">
            <DialogTitle
              className={muted ? "text-muted-foreground" : undefined}
            >
              {shown ? routeLabel(shown) : "Lane"}
            </DialogTitle>
            <DialogDescription>
              {editing
                ? "Build the route, then set equipment and charges."
                : shown
                  ? laneSummary(shown)
                  : "Freight charges and surcharges for this lane."}
            </DialogDescription>
          </div>
          {shown ? (
            editing ? (
              <div className="mt-0.5 flex shrink-0 items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={cancelEdit}
                >
                  Cancel
                </Button>
                <Button type="button" size="sm" onClick={commitEdit}>
                  Done
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <Switch
                  id={`lane-active-${shown.id}`}
                  size="sm"
                  checked={active}
                  onCheckedChange={(checked) => {
                    if (!rate) return
                    onChange({ ...rate, isActive: checked === true })
                  }}
                  aria-label="Lane is active"
                  title={active ? "Lane is active" : "Lane is inactive"}
                />
                <ButtonGroup
                  aria-label="Lane actions"
                  className="mt-0.5 shrink-0"
                >
                  <ButtonGroupSeparator />
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="outline"
                    onClick={beginEdit}
                  >
                    <PencilIcon className="size-4" />
                  </Button>
                  <ButtonGroupSeparator />
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="outline"
                    onClick={onRemove}
                    aria-label="Remove lane rate"
                  >
                    <TrashIcon className="size-4" />
                  </Button>
                </ButtonGroup>
              </div>
            )
          ) : null}
        </DialogHeader>
        <Separator />
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {editing && draft ? (
            <ContractRatePanel
              rate={draft}
              mode={mode}
              currency={currency}
              contractActive={contractActive}
              onChange={setDraft}
            />
          ) : shown ? (
            <ContractLaneView rate={shown} currency={currency} muted={muted} />
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function laneSummary(rate: FreightContractRate) {
  const viaPorts = rate.viaPorts.map((port) => port.trim()).filter(Boolean)
  const transit = transitLabel(rate)
  if (viaPorts.length === 0) return transit
  return (
    <>
      <span className="block">{transit}</span>
      <span className="block">Via {viaPorts.join(", ")}</span>
    </>
  )
}

function cloneRate(rate: FreightContractRate): FreightContractRate {
  return {
    ...rate,
    viaPorts: [...rate.viaPorts],
    equipment: rate.equipment.map((row) => ({ ...row })),
    charges: rate.charges.map((row) => ({ ...row })),
  }
}
