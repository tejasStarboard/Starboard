import type { PackCatalog } from "@workspace/quotes"
import {
  isCustomerField,
  PROPOSAL_ROLE_FIELDS,
  proposalPalette,
  type DocumentBlock,
} from "@workspace/documents"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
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
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"

export function TemplateInspector({
  pack,
  block,
  terms,
  onChange,
  onTermsChange,
  onDelete,
}: {
  pack: PackCatalog
  block: DocumentBlock | null
  terms?: string
  onChange: (patch: Partial<DocumentBlock>) => void
  onTermsChange?: (terms: string) => void
  onDelete: () => void
}) {
  if (!block) {
    return (
      <Empty className="border-0 py-8">
        <EmptyHeader>
          <EmptyTitle className="text-balance">Select a block</EmptyTitle>
          <EmptyDescription>
            Click a block on the page to edit its fields.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  const object = pack.objects.find((item) => item.key === block.objectKey)
  const roleFields = block.role ? (PROPOSAL_ROLE_FIELDS[block.role] ?? []) : []
  const fields =
    roleFields.length > 0
      ? roleFields
      : (object?.fields.filter(isCustomerField) ?? [])
  const roleLabel = block.role
    ? proposalPalette().find((item) => item.role === block.role)?.label
    : undefined
  const title =
    object?.label ??
    (block.chrome === "header"
      ? "Header"
      : block.chrome === "footer"
        ? "Footer"
        : undefined) ??
    roleLabel ??
    "Text"

  return (
    <Card size="sm">
      <CardHeader className="border-b">
        <CardTitle>{title}</CardTitle>
        <CardDescription>
          <Badge variant="outline">{block.role ?? block.kind}</Badge>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup className="gap-3">
          {block.kind === "text" &&
          block.role !== "terms" &&
          block.role !== "price-card" ? (
            <Field>
              <FieldLabel htmlFor="block-text">Text</FieldLabel>
              <Input
                id="block-text"
                value={block.text ?? ""}
                onChange={(event) => onChange({ text: event.target.value })}
              />
            </Field>
          ) : null}
          {block.role === "terms" && onTermsChange ? (
            <Field>
              <FieldLabel htmlFor="proposal-terms">
                Terms & conditions
              </FieldLabel>
              <Textarea
                id="proposal-terms"
                value={terms ?? ""}
                onChange={(event) => onTermsChange(event.target.value)}
                className="min-h-[240px] resize-y"
              />
            </Field>
          ) : null}
          {fields.length > 0 ? (
            <FieldSet>
              <FieldLegend variant="label">Fields</FieldLegend>
              <FieldGroup className="gap-2">
                {fields.map((field) => {
                  const checked = block.fieldKeys?.includes(field.key) ?? true
                  return (
                    <Field key={field.key} orientation="horizontal">
                      <Checkbox
                        id={`block-field-${field.key}`}
                        checked={checked}
                        onCheckedChange={(next) => {
                          const current = new Set(
                            block.fieldKeys ?? fields.map((item) => item.key)
                          )
                          if (next === true) current.add(field.key)
                          else current.delete(field.key)
                          onChange({ fieldKeys: [...current] })
                        }}
                      />
                      <FieldLabel htmlFor={`block-field-${field.key}`}>
                        {field.label}
                      </FieldLabel>
                    </Field>
                  )
                })}
              </FieldGroup>
            </FieldSet>
          ) : null}
        </FieldGroup>
      </CardContent>
      <CardFooter>
        <Button size="sm" variant="outline" onClick={onDelete}>
          Delete block
        </Button>
      </CardFooter>
    </Card>
  )
}
