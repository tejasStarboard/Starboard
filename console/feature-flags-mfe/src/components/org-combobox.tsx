import { useEffect, useMemo, useState } from "react"
import { toast } from "@workspace/shell-kit"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@workspace/ui/components/combobox"

type OrgSummary = {
  id: string
  name: string
  slug: string
}

export type OrgOption = {
  value: string
  label: string
}

type OrgComboboxProps = {
  value: string
  onValueChange: (orgId: string) => void
  id?: string
  placeholder?: string
  className?: string
  allowEmpty?: boolean
  disabled?: boolean
}

function toOption(org: OrgSummary): OrgOption {
  return {
    value: org.id,
    label: org.name || org.slug || org.id,
  }
}

async function listOrgs(): Promise<OrgSummary[]> {
  const res = await fetch("/api/v1/admin/orgs", { credentials: "include" })
  if (!res.ok) {
    throw new Error(res.statusText || `HTTP ${res.status}`)
  }
  const body = (await res.json()) as { items: OrgSummary[] }
  return body.items ?? []
}

export function OrgCombobox({
  value,
  onValueChange,
  id,
  placeholder = "Select organization…",
  className,
  allowEmpty = false,
  disabled = false,
}: OrgComboboxProps) {
  const [orgs, setOrgs] = useState<OrgOption[]>([])
  const [loadFailed, setLoadFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const items = await listOrgs()
        if (cancelled) return
        setOrgs(items.map(toOption))
        setLoadFailed(false)
      } catch (err) {
        if (cancelled) return
        setLoadFailed(true)
        toast.error(err instanceof Error ? err.message : "Failed to load orgs")
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const selected = useMemo(
    () => orgs.find((org) => org.value === value) ?? null,
    [orgs, value]
  )

  return (
    <div className={className}>
      <Combobox
        items={orgs}
        value={selected}
        onValueChange={(next) => {
          onValueChange(next?.value ?? "")
        }}
        itemToStringLabel={(item) => item?.label ?? ""}
        isItemEqualToValue={(a, b) => a.value === b.value}
        disabled={disabled}
      >
        <ComboboxInput
          id={id}
          placeholder={loadFailed ? "Could not load orgs" : placeholder}
          showClear={allowEmpty}
          disabled={disabled || loadFailed}
          className="w-full min-w-[16rem]"
        />
        <ComboboxContent>
          <ComboboxEmpty>No organizations found.</ComboboxEmpty>
          <ComboboxList>
            {(org: OrgOption) => (
              <ComboboxItem key={org.value} value={org}>
                <span className="truncate">{org.label}</span>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  )
}
