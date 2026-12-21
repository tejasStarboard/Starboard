import { FilesIcon, PlusIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import { RemoteTopBar } from "@workspace/ui/components/remote-top-bar"

import { BrowseList } from "@/components/browse/browse-list"
import { ContractCard } from "@/components/browse/contract-card"
import { ContractCreateDialog } from "@/components/browse/contract-create-dialog"
import { ContractFilters } from "@/components/browse/contract-filters"
import { useBrowseLayout } from "@/hooks/use-browse-layout"
import { useContractBrowse } from "@/hooks/use-contract-browse"

export function ContractBrowse() {
  const browse = useContractBrowse()
  const { layout, setBrowseLayout } = useBrowseLayout()

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <RemoteTopBar
        icon={<FilesIcon />}
        rootLabel="Contracts"
        trailing={
          <Button size="sm" onClick={browse.openCreate}>
            <PlusIcon className="size-4" />
            New contract
          </Button>
        }
      />
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden p-4 md:p-6">
        <ContractFilters
          query={browse.query}
          carrier={browse.carrier}
          mode={browse.mode}
          status={browse.status}
          layout={layout}
          advancedOpen={browse.advancedOpen}
          activeFilterCount={browse.activeFilterCount}
          onQuery={browse.setQuery}
          onCarrier={browse.setCarrier}
          onMode={browse.setMode}
          onStatus={browse.setStatus}
          onLayout={setBrowseLayout}
          onAdvancedOpenChange={browse.setAdvancedOpen}
          onClear={browse.clearFilters}
        />
        <div className="min-h-0 flex-1 overflow-auto">
          <BrowseList
            loading={browse.loading}
            layout={layout}
            count={browse.items.length}
            emptyTitle={browse.emptyTitle}
            emptyDescription={browse.emptyDescription}
          >
            {browse.items.map((item) => (
              <ContractCard
                key={item.id}
                item={item}
                layout={layout}
                onOpen={browse.openContract}
                onDelete={browse.deleteContract}
                onSetActive={browse.setContractActive}
              />
            ))}
          </BrowseList>
        </div>
      </div>
      <ContractCreateDialog
        open={browse.createOpen}
        draft={browse.createDraft}
        pending={browse.creating}
        onOpenChange={browse.setCreateOpen}
        onDraft={browse.patchCreateDraft}
        onCreate={browse.createContract}
      />
    </div>
  )
}
