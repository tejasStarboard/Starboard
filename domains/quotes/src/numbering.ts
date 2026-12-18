export type DocumentKind = "RFQ" | "Q"

export function formatDocumentNumber(
  kind: DocumentKind,
  seq: number,
  year = new Date().getUTCFullYear()
): string {
  return `${kind}-${year}-${String(seq).padStart(4, "0")}`
}

export function parseDocumentSeq(number: string): number | null {
  const match = /^(?:RFQ|Q)-\d{4}-(\d+)$/.exec(number)
  if (!match?.[1]) return null
  const seq = Number(match[1])
  return Number.isFinite(seq) ? seq : null
}
