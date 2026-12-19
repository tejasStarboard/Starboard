import type { PackCatalog } from "@workspace/quotes-kernel"

import { isCustomerField } from "./resolve"
import type { DocumentBlock, TemplateDocument } from "./types"
import { A4_PAGE } from "./types"

function fieldKeys(pack: PackCatalog, objectKey: string): string[] {
  const object = pack.objects.find((item) => item.key === objectKey)
  if (!object) return []
  return object.fields.filter(isCustomerField).map((field) => field.key)
}

function block(
  partial: Omit<DocumentBlock, "page" | "repeat"> & {
    repeat?: DocumentBlock["repeat"]
  }
): DocumentBlock {
  return {
    page: 1,
    repeat: partial.repeat ?? "none",
    ...partial,
  }
}

/** Seed a proposal from whatever objects the installed pack exposes. */
export function seedPackDocument(pack: PackCatalog): TemplateDocument {
  const blocks: DocumentBlock[] = [
    block({
      id: "header",
      kind: "chrome",
      chrome: "header",
      x: 10,
      y: 8,
      w: 190,
      h: 32,
      repeat: "every-page",
    }),
    block({
      id: "footer",
      kind: "chrome",
      chrome: "footer",
      x: 10,
      y: 276,
      w: 190,
      h: 12,
      repeat: "every-page",
    }),
  ]

  let y = 44
  for (const object of pack.objects) {
    const keys = fieldKeys(pack, object.key)
    const repeating = object.key === "charge" || object.key === "accessorial"
    const height = repeating ? 36 : 28
    if (y + height > 270) break
    blocks.push(
      block({
        id: `${repeating ? "collection" : "object"}-${object.key}`,
        kind: repeating ? "collection" : "object",
        objectKey: object.key,
        fieldKeys: keys,
        x: 12,
        y,
        w: 186,
        h: height,
      })
    )
    y += height + 4
  }

  blocks.push(
    block({
      id: "terms",
      kind: "text",
      text: "This proposal is valid until the date shown on the quote.",
      x: 12,
      y: Math.min(y, 248),
      w: 186,
      h: 20,
    })
  )

  return { page: A4_PAGE, blocks }
}

export function seedFreightDocument(pack: PackCatalog): TemplateDocument {
  return seedPackDocument(pack)
}
