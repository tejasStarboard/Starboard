import type { BrowseLayout } from "@/lib/browse-layout"

export function BrowseThumb({
  label,
  layout = "list",
}: {
  label: string
  layout?: BrowseLayout
}) {
  return (
    <div
      aria-hidden
      className={
        layout === "grid"
          ? "flex h-28 w-full flex-col gap-1.5 border bg-background p-2"
          : "flex h-16 w-12 shrink-0 flex-col gap-1 border bg-background p-1.5"
      }
    >
      <span className="h-1 w-6 bg-foreground/70" />
      <span className="h-0.5 w-full bg-muted-foreground/40" />
      <span className="h-0.5 w-4/5 bg-muted-foreground/30" />
      <span className="mt-auto truncate font-mono text-[8px] text-muted-foreground">
        {label}
      </span>
    </div>
  )
}
