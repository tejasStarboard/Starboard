import { PlusIcon } from "@phosphor-icons/react"
import { createFileRoute } from "@tanstack/react-router"
import { toast, useQueryErrorToast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { useState } from "react"

import { SettingsPage } from "@/components/settings-page"
import {
  useCreatePricingTierMutation,
  usePricingTiersQuery,
} from "@/hooks/use-settings-queries"
import { getSectionMeta } from "@/lib/settings-meta"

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
    <SettingsPage {...getSectionMeta("quote-tool")}>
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
          <p className="text-sm text-muted-foreground" role="status">
            Loading…
          </p>
        ) : !items || items.length === 0 ? (
          <Empty className="border p-6">
            <EmptyHeader>
              <EmptyTitle>No tiers yet</EmptyTitle>
              <EmptyDescription>
                Quotes fall back to a 10% default margin.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="overflow-hidden border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="px-3">Name</TableHead>
                  <TableHead className="px-3">Mode</TableHead>
                  <TableHead className="px-3 text-right">Value</TableHead>
                  <TableHead className="px-3">Default</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((tier) => (
                  <TableRow key={tier.id}>
                    <TableCell className="px-3 font-medium">
                      {tier.name}
                    </TableCell>
                    <TableCell className="px-3 text-muted-foreground">
                      {tier.marginMode}
                    </TableCell>
                    <TableCell className="px-3 text-right tabular-nums">
                      {tier.marginValue}
                    </TableCell>
                    <TableCell className="px-3 text-muted-foreground">
                      {tier.isGlobalDefault ? "Yes" : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </SettingsPage>
  )
}
