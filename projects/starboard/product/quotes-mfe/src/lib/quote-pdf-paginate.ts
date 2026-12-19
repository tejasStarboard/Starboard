import type { QuotePdfBlock } from "@/lib/quote-pdf-blocks"

export function packQuotePdfPages(
  blocks: QuotePdfBlock[],
  heights: number[],
  available: number
): number[][] {
  const pages: number[][] = [[]]
  let used = 0
  const chargeHeadIndex = blocks.findIndex(
    (block) => block.kind === "charge-head"
  )
  const chargeHeadHeight =
    chargeHeadIndex >= 0 ? (heights[chargeHeadIndex] ?? 0) : 0

  for (let index = 0; index < blocks.length; index += 1) {
    const height = heights[index] ?? 0
    const block = blocks[index]
    const nextHeight = heights[index + 1] ?? 0
    const keepWithNext =
      block?.kind === "section" || block?.kind === "charge-head"
    const needed = keepWithNext ? height + nextHeight : height
    const page = pages[pages.length - 1]!

    if (page.length > 0 && used + needed > available) {
      const nextPage: number[] = []
      if (block?.kind === "charge" && chargeHeadIndex >= 0) {
        nextPage.push(chargeHeadIndex)
        used = chargeHeadHeight
      } else {
        used = 0
      }
      pages.push(nextPage)
    }

    pages[pages.length - 1]!.push(index)
    used += height
  }

  return pages.filter((page) => page.length > 0)
}
