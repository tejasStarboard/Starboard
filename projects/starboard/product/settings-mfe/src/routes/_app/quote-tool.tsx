import { InvoiceIcon, PlusIcon } from "@phosphor-icons/react"
import { createFileRoute } from "@tanstack/react-router"
import { toast, useQueryErrorToast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { useState } from "react"

import { SettingsPage } from "@/components/settings-page"
import {
  useCreatePricingTierMutation,
  usePricingTiersQuery,
} from "@/hooks/use-settings-queries"

export const Route = createFileRoute("/_app/quote-tool")({
  component: QuoteToolSettingsPage,
})

function QuoteToolSettingsPage() {
  const query = usePricingTiersQuery()
  const create = useCreatePricingTierMutation()
  const [name, setName] = useState("")
  const [marginValue, setMarginValue] = useState("10")
  const [asDefault, setAsDefault] = useState(false)
  const items = query.data

  useQueryErrorToast(query.error)

  return (
    <SettingsPage
      title="Quote Tool"
      description="Pricing tiers used when applying sell margins on quote charge lines."
      icon={InvoiceIcon}
    >
      <div className="flex flex-col gap-6">
        <div className="grid max-w-xl gap-3 sm:grid-cols-[1fr_8rem_auto] sm:items-end">
          <div className="flex flex-col gap-2">
            <Label htmlFor="tierName">Tier name</Label>
            <Input
              id="tierName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Standard"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="margin">Margin %</Label>
            <Input
              id="margin"
              value={marginValue}
              onChange={(e) => setMarginValue(e.target.value)}
            />
          </div>
          <Button
            size="sm"
            disabled={create.isPending || !name.trim()}
            onClick={() => {
              void create
                .mutateAsync({
                  name: name.trim(),
                  marginValue,
                  isGlobalDefault: asDefault,
                })
                .then(() => {
                  setName("")
                  setMarginValue("10")
                  setAsDefault(false)
                  toast.success("Tier created")
                })
                .catch((err: Error) => toast.error(err.message))
            }}
          >
            <PlusIcon className="size-4" />
            Add
          </Button>
        </div>
        <Field orientation="horizontal">
          <Checkbox
            id="tier-as-default"
            checked={asDefault}
            onCheckedChange={(checked) => setAsDefault(checked === true)}
          />
          <FieldLabel htmlFor="tier-as-default">Set as org default</FieldLabel>
        </Field>

        {query.isPending ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : !items || items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No tiers yet. Quotes fall back to a 10% default margin.
          </p>
        ) : (
          <div className="overflow-hidden rounded-lg border">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/40 text-left text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Name</th>
                  <th className="px-3 py-2 font-medium">Mode</th>
                  <th className="px-3 py-2 text-right font-medium">Value</th>
                  <th className="px-3 py-2 font-medium">Default</th>
                </tr>
              </thead>
              <tbody>
                {items.map((tier) => (
                  <tr key={tier.id} className="border-b last:border-0">
                    <td className="px-3 py-2 font-medium">{tier.name}</td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {tier.marginMode}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {tier.marginValue}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {tier.isGlobalDefault ? "Yes" : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </SettingsPage>
  )
}
