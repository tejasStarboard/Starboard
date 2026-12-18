import { useStatusBarItems } from "@workspace/shell-kit"
import { Separator } from "@workspace/ui/components/separator"

export function StatusBar() {
  const items = useStatusBarItems()
  const left = items.filter((i) => i.alignment === "left")
  const right = items.filter((i) => i.alignment === "right")

  return (
    <footer className="flex h-6 shrink-0 flex-col bg-muted/40 font-mono text-[10px] text-muted-foreground">
      <Separator />
      <div className="flex min-h-0 flex-1 items-center justify-between px-2">
        <div className="flex items-center gap-3">
          <span>shell</span>
          {left.map((item) => {
            const Comp = item.render
            return <Comp key={item.id} />
          })}
        </div>
        <div className="flex items-center gap-3">
          {right.map((item) => {
            const Comp = item.render
            return <Comp key={item.id} />
          })}
          <span>UTF-8</span>
        </div>
      </div>
    </footer>
  )
}
