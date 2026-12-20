import type { CanvasNode } from "@workspace/documents"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

export function CanvasSelectionInspector({
  nodes,
  enteredGroupId,
  onGroup,
  onUngroup,
  onDelete,
}: {
  nodes: CanvasNode[]
  enteredGroupId: string | null
  onGroup: () => void
  onUngroup: () => void
  onDelete: () => void
}) {
  const group =
    nodes.length === 1 && nodes[0]?.kind === "group" ? nodes[0] : null
  const canGroup = nodes.length >= 2
  const canUngroup = Boolean(group) || Boolean(enteredGroupId)

  return (
    <Card size="sm">
      <CardHeader className="border-b">
        <CardTitle>
          {group
            ? "Group"
            : nodes.length > 1
              ? `${nodes.length} objects`
              : "Select an object"}
        </CardTitle>
      </CardHeader>
      <CardContent className="text-xs text-muted-foreground">
        {group
          ? "This group moves as one item. Double-click it to select an object inside."
          : canGroup
            ? "Shift-click to add objects, then group them into one item."
            : "Click a canvas object to edit style, binding, and geometry."}
      </CardContent>
      <CardFooter className="flex flex-wrap gap-2">
        {canGroup ? (
          <Button size="sm" onClick={onGroup}>
            Group
          </Button>
        ) : null}
        {canUngroup ? (
          <Button size="sm" variant="outline" onClick={onUngroup}>
            Ungroup
          </Button>
        ) : null}
        {nodes.length > 0 ? (
          <Button size="sm" variant="outline" onClick={onDelete}>
            Delete
          </Button>
        ) : null}
      </CardFooter>
    </Card>
  )
}
