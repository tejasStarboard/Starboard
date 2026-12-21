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
import { TemplateCard } from "@/components/browse/template-card"
import { TemplateCreateDialog } from "@/components/browse/template-create-dialog"
import { TemplateRenameDialog } from "@/components/browse/template-rename-dialog"
import { useBrowseLayout } from "@/hooks/use-browse-layout"
import { useTemplateBrowse } from "@/hooks/use-template-browse"

export function TemplateBrowse() {
  const browse = useTemplateBrowse()
  const { layout, setBrowseLayout } = useBrowseLayout()

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <RemoteTopBar
        icon={<FileTextIcon />}
        rootLabel="Templates"
        rootLink={<Link to="/" />}
        trailing={
          <Button size="sm" onClick={() => browse.setCreateOpen(true)}>
            <PlusIcon className="size-4" />
            New template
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
              placeholder="Search templates"
              aria-label="Search templates"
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
              browse.query.trim() ? "No matching templates" : "No templates yet"
            }
            emptyDescription={
              browse.query.trim()
                ? "Try a different name or pack filter."
                : "Create a template to design quote and booking documents."
            }
          >
            {browse.items.map((item) => (
              <TemplateCard
                key={item.id}
                item={item}
                layout={layout}
                onOpen={browse.openTemplate}
                onRename={browse.startRename}
                onDuplicate={browse.duplicate}
                onMakeDefault={browse.makeDefault}
                onDelete={browse.remove}
              />
            ))}
          </BrowseList>
        </div>
      </div>

      <TemplateCreateDialog
        open={browse.createOpen}
        name={browse.name}
        packKind={browse.packKind}
        pending={browse.creating}
        onOpenChange={browse.setCreateOpen}
        onName={browse.setName}
        onPackKind={browse.changeCreatePack}
        onCreate={browse.createTemplate}
      />
      <TemplateRenameDialog
        open={browse.renameItem !== null}
        name={browse.renameName}
        pending={browse.renaming}
        onOpenChange={(open) => {
          if (!open) browse.closeRename()
        }}
        onName={browse.setRenameName}
        onSave={browse.saveRename}
      />
    </div>
  )
}
