import { InvoiceIcon, PlusIcon } from "@phosphor-icons/react"
import { createFileRoute } from "@tanstack/react-router"
import { toast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { useEffect, useState } from "react"

import { SettingsPage } from "@/components/settings-page"

export const Route = createFileRoute("/_app/quote-tool")({
  component: QuoteToolSettingsPage,
})

type PricingTier = {
  id: string
  name: string
  isGlobalDefault: boolean
  marginMode: string
  marginValue: string
  currency: string
}

async function listTiers(): Promise<PricingTier[]> {
  const res = await fetch("/api/v1/quotes/pricing-tiers", {
    credentials: "include",
  })
  if (!res.ok) throw new Error(`Failed to load tiers (${res.status})`)
  const body = (await res.json()) as { items: PricingTier[] }
  return body.items
}

async function createTier(input: {
  name: string
  marginValue: string
  isGlobalDefault: boolean
}): Promise<PricingTier> {
  const res = await fetch("/api/v1/quotes/pricing-tiers", {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      name: input.name,
      marginMode: "percentage",
      marginValue: input.marginValue,
      isGlobalDefault: input.isGlobalDefault,
    }),
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      message?: string
    } | null
    throw new Error(body?.message ?? `Failed to create tier (${res.status})`)
  }
  return (await res.json()) as PricingTier
}

function QuoteToolSettingsPage() {
  const [items, setItems] = useState<PricingTier[] | null>(null)
  const [name, setName] = useState("")
  const [marginValue, setMarginValue] = useState("10")
  const [asDefault, setAsDefault] = useState(false)
  const [pending, setPending] = useState(false)

  function reload() {
    void listTiers()
      .then(setItems)
      .catch((err: Error) => {
        setItems([])
        toast.error(err.message)
      })
  }

  useEffect(() => {
    reload()
  }, [])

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
            disabled={pending || !name.trim()}
            onClick={() => {
              setPending(true)
              void createTier({
                name: name.trim(),
                marginValue,
                isGlobalDefault: asDefault,
              })
                .then(() => {
                  setName("")
                  setMarginValue("10")
                  setAsDefault(false)
                  toast.success("Tier created")
                  reload()
                })
                .catch((err: Error) => toast.error(err.message))
                .finally(() => setPending(false))
            }}
          >
            <PlusIcon className="size-4" />
            Add
          </Button>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4"
            checked={asDefault}
            onChange={(e) => setAsDefault(e.target.checked)}
          />
          Set as org default
        </label>

        {items === null ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : items.length === 0 ? (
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
