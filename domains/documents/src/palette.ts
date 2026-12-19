import type { PackCatalog } from "@workspace/quotes-kernel"

import { isCustomerField } from "./resolve"
import type { DocumentBlockKind } from "./types"

export type PaletteItem = {
  id: string
  kind: DocumentBlockKind
  label: string
  objectKey?: string
  fieldKeys?: string[]
  chrome?: "header" | "footer"
  role?: string
}

export function paletteFromPack(pack: PackCatalog): PaletteItem[] {
  const items: PaletteItem[] = [
    { id: "chrome-header", kind: "chrome", label: "Header", chrome: "header" },
    { id: "chrome-footer", kind: "chrome", label: "Footer", chrome: "footer" },
    { id: "text", kind: "text", label: "Text" },
  ]

  for (const object of pack.objects) {
    const fieldKeys = object.fields
      .filter(isCustomerField)
      .map((field) => field.key)
    items.push({
      id: `object-${object.key}`,
      kind: "object",
      label: object.label,
      objectKey: object.key,
      fieldKeys,
    })
    items.push({
      id: `collection-${object.key}`,
      kind: "collection",
      label: `${object.label} rows`,
      objectKey: object.key,
      fieldKeys,
    })
  }

  return items
}
