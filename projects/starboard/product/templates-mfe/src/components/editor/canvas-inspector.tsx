import {
  connectorCatalog,
  rowConnectors,
  VALUE_FORMATS,
  type CanvasNode,
  type DataConnector,
  type DocumentPackKind,
  resolvedNodeStyle,
  type NodeStyle,
} from "@workspace/documents"
import type { PackCatalog } from "@workspace/quotes"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Field, FieldGroup, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

import { CanvasShapeInspector } from "@/components/editor/canvas-shape-inspector"

export function CanvasInspector({
  pack,
  packKind,
  collectionKey,
  node,
  onChange,
  onDelete,
}: {
  pack: PackCatalog
  packKind: DocumentPackKind
  collectionKey?: string
  node: CanvasNode | null
  onChange: (patch: Partial<CanvasNode>) => void
  onDelete: () => void
}) {
  if (!node) {
    return (
      <Empty className="border-0 py-8">
        <EmptyHeader>
          <EmptyTitle>Select an object</EmptyTitle>
          <EmptyDescription>
            Click a canvas object to edit style, binding, and geometry.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  const connectors: DataConnector[] = collectionKey
    ? [
        ...connectorCatalog(packKind, pack).filter(
          (item) =>
            item.group !== "pack" || item.collectionKey !== collectionKey
        ),
        ...rowConnectors(pack, collectionKey),
      ]
    : connectorCatalog(packKind, pack)

  function patchStyle(patch: Partial<NodeStyle>) {
    if (!node) return
    onChange({ style: { ...resolvedNodeStyle(node.style), ...patch } })
  }

  return (
    <Card size="sm">
      <CardHeader className="border-b">
        <CardTitle className="capitalize">{node.kind}</CardTitle>
      </CardHeader>
      <CardContent>
        <FieldGroup className="gap-3">
          {node.kind === "image" ? (
            <>
              <Field>
                <FieldLabel>Source</FieldLabel>
                <Select
                  value={node.imageSource ?? "company_logo"}
                  onValueChange={(value) =>
                    onChange({
                      imageSource: value === "url" ? "url" : "company_logo",
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="company_logo">Company logo</SelectItem>
                    <SelectItem value="url">Image URL</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              {node.imageSource === "url" ? (
                <Field>
                  <FieldLabel htmlFor="node-src">URL</FieldLabel>
                  <Input
                    id="node-src"
                    value={node.src ?? ""}
                    onChange={(event) => onChange({ src: event.target.value })}
                  />
                </Field>
              ) : null}
            </>
          ) : null}
          {node.kind === "variable" ? (
            <>
              <Field>
                <FieldLabel>Connector</FieldLabel>
                <Select
                  value={node.connectorId ?? ""}
                  onValueChange={(value) =>
                    onChange({ connectorId: String(value) })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a field" />
                  </SelectTrigger>
                  <SelectContent>
                    {connectors.map((connector) => (
                      <SelectItem key={connector.id} value={connector.id}>
                        {connector.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel>Format</FieldLabel>
                <Select
                  value={node.format ?? "text"}
                  onValueChange={(value) =>
                    onChange({
                      format:
                        value === "money" || value === "date" ? value : "text",
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {VALUE_FORMATS.map((format) => (
                      <SelectItem key={format} value={format}>
                        {format}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field orientation="horizontal">
                <Checkbox
                  checked={Boolean(node.showLabel)}
                  onCheckedChange={(next) =>
                    onChange({ showLabel: next === true })
                  }
                />
                <FieldLabel>Show label</FieldLabel>
              </Field>
              <Field>
                <FieldLabel htmlFor="node-placeholder">Placeholder</FieldLabel>
                <Textarea
                  id="node-placeholder"
                  value={node.placeholder ?? ""}
                  rows={4}
                  onChange={(event) =>
                    onChange({ placeholder: event.target.value })
                  }
                />
              </Field>
            </>
          ) : null}
          {node.kind === "shape" ? (
            <CanvasShapeInspector node={node} onChange={onChange} />
          ) : (
            <>
              <Field>
                <FieldLabel htmlFor="node-size">Font size</FieldLabel>
                <Input
                  id="node-size"
                  type="number"
                  value={node.style.fontSize}
                  onChange={(event) =>
                    patchStyle({ fontSize: Number(event.target.value) || 11 })
                  }
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="node-weight">Font weight</FieldLabel>
                <Input
                  id="node-weight"
                  type="number"
                  value={node.style.fontWeight}
                  onChange={(event) =>
                    patchStyle({
                      fontWeight: Number(event.target.value) || 400,
                    })
                  }
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="node-color">Color</FieldLabel>
                <Input
                  id="node-color"
                  type="color"
                  value={node.style.color}
                  onChange={(event) =>
                    patchStyle({ color: event.target.value })
                  }
                />
              </Field>
              <Field>
                <FieldLabel>Align</FieldLabel>
                <Select
                  value={node.style.align}
                  onValueChange={(value) =>
                    patchStyle({
                      align:
                        value === "center" || value === "right"
                          ? value
                          : "left",
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="left">Left</SelectItem>
                    <SelectItem value="center">Center</SelectItem>
                    <SelectItem value="right">Right</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel htmlFor="node-fill">Fill</FieldLabel>
                <Input
                  id="node-fill"
                  type="color"
                  value={
                    node.style.fill === "transparent"
                      ? "#ffffff"
                      : node.style.fill
                  }
                  onChange={(event) => patchStyle({ fill: event.target.value })}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="node-stroke">Stroke</FieldLabel>
                <Input
                  id="node-stroke"
                  type="color"
                  value={
                    node.style.stroke === "transparent"
                      ? "#111111"
                      : node.style.stroke
                  }
                  onChange={(event) =>
                    patchStyle({
                      stroke: event.target.value,
                      strokeWidth: Math.max(node.style.strokeWidth, 1),
                    })
                  }
                />
              </Field>
            </>
          )}
          <Field orientation="horizontal">
            <Checkbox
              checked={node.repeat === "every-page"}
              onCheckedChange={(next) =>
                onChange({ repeat: next === true ? "every-page" : "none" })
              }
            />
            <FieldLabel>Repeat on every page</FieldLabel>
          </Field>
        </FieldGroup>
      </CardContent>
      <CardFooter>
        <Button size="sm" variant="outline" onClick={onDelete}>
          Delete
        </Button>
      </CardFooter>
    </Card>
  )
}
