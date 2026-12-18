import { BuildingsIcon } from "@phosphor-icons/react"
import { useMemo } from "react"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@workspace/ui/components/combobox"
import {
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
} from "@workspace/ui/components/sidebar"

import { useAdminOrg } from "@/lib/admin-org"
import type { OrgSummary } from "@/lib/admin-api"

type OrgOption = {
  value: string
  label: string
  slug: string
}

function toOption(org: OrgSummary): OrgOption {
  return {
    value: org.id,
    label: org.name || org.slug || org.id,
    slug: org.slug,
  }
}

export function OrgSwitcher() {
  const { orgs, orgId, loading, setOrgId } = useAdminOrg()

  const options = useMemo(() => orgs.map(toOption), [orgs])
  const selected = useMemo(
    () => options.find((org) => org.value === orgId) ?? null,
    [options, orgId]
  )

  return (
    <SidebarHeader className="border-b border-sidebar-border">
      <SidebarMenu>
        <SidebarMenuItem>
          <div className="flex w-full flex-col gap-1.5 px-1 py-1">
            <div className="flex items-center gap-1.5 px-1 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
              <BuildingsIcon className="size-3" weight="duotone" />
              Organization
            </div>
            <Combobox
              items={options}
              value={selected}
              onValueChange={(next) => {
                if (next?.value) setOrgId(next.value)
              }}
              itemToStringLabel={(item) => item?.label ?? ""}
              isItemEqualToValue={(a, b) => a.value === b.value}
              disabled={loading || options.length === 0}
            >
              <ComboboxInput
                placeholder={
                  loading
                    ? "Loading orgs…"
                    : options.length === 0
                      ? "No organizations"
                      : "Select organization…"
                }
                className="w-full"
                disabled={loading || options.length === 0}
              />
              <ComboboxContent className="min-w-[14rem]">
                <ComboboxEmpty>No organizations found.</ComboboxEmpty>
                <ComboboxList>
                  {(org: OrgOption) => (
                    <ComboboxItem key={org.value} value={org}>
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate">{org.label}</span>
                        <span className="truncate text-[10px] text-muted-foreground">
                          {org.slug}
                        </span>
                      </span>
                    </ComboboxItem>
                  )}
                </ComboboxList>
              </ComboboxContent>
            </Combobox>
          </div>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarHeader>
  )
}
