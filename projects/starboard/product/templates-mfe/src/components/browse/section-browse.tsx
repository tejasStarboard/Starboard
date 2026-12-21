import {
  FileTextIcon,
  MagnifyingGlassIcon,
  PlusIcon,
} from "@phosphor-icons/react"
import { Link } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { RemoteTopBar } from "@workspace/ui/components/remote-top-bar"

import { BrowseLayoutToggle } from "@/components/browse/browse-layout-toggle"
import { BrowseList } from "@/components/browse/browse-list"
import { PackFilterSelect } from "@/components/browse/pack-filter-select"
import { SectionCard } from "@/components/browse/section-card"
import { SectionCreateDialog } from "@/components/browse/section-create-dialog"
import { useBrowseLayout } from "@/hooks/use-browse-layout"
import { useSectionBrowse } from "@/hooks/use-section-browse"

export function SectionBrowse() {
  const browse = useSectionBrowse()
  const { layout, setBrowseLayout } = useBrowseLayout()

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <RemoteTopBar
        icon={<FileTextIcon />}
        rootLabel="Templates"
        rootLink={<Link to="/" />}
        current={{ label: "Sections" }}
        trailing={
          <Button size="sm" onClick={() => browse.setCreateOpen(true)}>
            <PlusIcon className="size-4" />
            New section
          </Button>
        }
      />
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden p-4 md:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-56">
            <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-8"
              value={browse.query}
              onChange={(event) => browse.setQuery(event.target.value)}
              placeholder="Search sections"
              aria-label="Search sections"
            />
          </div>
          <PackFilterSelect pack={browse.pack} onChange={browse.setPack} />
          <BrowseLayoutToggle layout={layout} onChange={setBrowseLayout} />
        </div>
        <div className="min-h-0 flex-1 overflow-auto">
          <BrowseList
            loading={browse.loading}
            layout={layout}
            count={browse.items.length}
            emptyTitle={
              browse.query.trim() ? "No matching sections" : "No sections yet"
            }
            emptyDescription={
              browse.query.trim()
                ? "Try a different name or pack filter."
                : "Create a section to reuse tables across templates."
            }
          >
            {browse.items.map((item) => (
              <SectionCard
                key={item.id}
                item={item}
                layout={layout}
                onOpen={browse.openSection}
                onDelete={browse.remove}
              />
            ))}
          </BrowseList>
        </div>
      </div>

      <SectionCreateDialog
        open={browse.createOpen}
        name={browse.name}
        packKind={browse.packKind}
        collectionKey={browse.collectionKey}
        collections={browse.collections}
        pending={browse.creating}
        onOpenChange={browse.setCreateOpen}
        onName={browse.setName}
        onPackKind={browse.changeCreatePack}
        onCollectionKey={browse.setCollectionKey}
        onCreate={browse.createSection}
      />
    </div>
  )
}
