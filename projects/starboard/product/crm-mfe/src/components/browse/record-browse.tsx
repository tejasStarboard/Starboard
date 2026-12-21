import { BuildingsIcon, PlusIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { RemoteTopBar } from "@workspace/ui/components/remote-top-bar"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

import { BrowseLayoutToggle } from "@/components/browse/browse-layout-toggle"
import { BrowseList } from "@/components/browse/browse-list"
import { RecordCard } from "@/components/browse/record-card"
import { RecordCreateDialog } from "@/components/browse/record-create-dialog"
import { useBrowseLayout } from "@/hooks/use-browse-layout"
import { useRecordBrowse } from "@/hooks/use-record-browse"
import type { CrmBrowseKind } from "@/lib/object-config"
import { recordSubtitle } from "@/lib/record-subtitle"

const ACCOUNT_ROLE_FILTERS = [
  { value: "customer", label: "Customer" },
  { value: "vendor", label: "Vendor" },
  { value: "carrier", label: "Carrier" },
  { value: "origin_agent", label: "Origin Agent" },
  { value: "dest_agent", label: "Destination Agent" },
] as const

export function RecordBrowse({ kind }: { kind: CrmBrowseKind }) {
  const browse = useRecordBrowse(kind)
  const { layout, setBrowseLayout } = useBrowseLayout()

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <RemoteTopBar
        icon={<BuildingsIcon />}
        rootLabel="CRM"
        current={{ label: browse.config.plural }}
        trailing={
          <Button size="sm" onClick={() => browse.setCreateOpen(true)}>
            <PlusIcon className="size-4" />
            {browse.config.createLabel}
          </Button>
        }
      />
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden p-4 md:p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Input
            value={browse.query}
            onChange={(event) => browse.setQuery(event.target.value)}
            placeholder={`Search ${browse.config.plural.toLowerCase()}`}
            aria-label={`Search ${browse.config.plural.toLowerCase()}`}
            className="sm:max-w-xs"
          />
          <Select
            value={browse.status}
            onValueChange={(value) => value && browse.setStatus(value)}
          >
            <SelectTrigger className="sm:w-40" aria-label="Status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {browse.config.statusOptions.map((item) => (
                <SelectItem key={item} value={item}>
                  {item.replace("_", " ")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {kind === "account" ? (
            <Select
              value={browse.role}
              onValueChange={(value) => value && browse.setRole(value)}
            >
              <SelectTrigger className="sm:w-40" aria-label="Role">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All roles</SelectItem>
                {ACCOUNT_ROLE_FILTERS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
          <BrowseLayoutToggle layout={layout} onChange={setBrowseLayout} />
        </div>
        <div className="min-h-0 flex-1 overflow-auto">
          <BrowseList
            loading={browse.loading}
            layout={layout}
            count={browse.items.length}
            emptyTitle={browse.emptyTitle}
            emptyDescription={browse.emptyDescription}
          >
            {browse.items.map((item) => (
              <RecordCard
                key={item.id}
                config={browse.config}
                record={
                  item as Record<string, unknown> & {
                    id: string
                    isActive: boolean
                  }
                }
                layout={layout}
                subtitle={recordSubtitle(kind, item as Record<string, unknown>)}
                onOpen={browse.openRecord}
                onDeactivate={browse.deactivateRecord}
              />
            ))}
          </BrowseList>
        </div>
      </div>
      <RecordCreateDialog
        config={browse.config}
        open={browse.createOpen}
        pending={browse.creating}
        onOpenChange={browse.setCreateOpen}
        onCreate={browse.createRecord}
      />
    </div>
  )
}
