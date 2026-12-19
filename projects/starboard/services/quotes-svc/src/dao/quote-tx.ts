import type { Db } from "@workspace/db"
import type { JsonObject } from "@workspace/module-kit"
import { quoteEvents, quoteRecords } from "@workspace/db/schema/quotes"
import { generateQuoteShortId } from "@workspace/quotes"
import { and, eq } from "drizzle-orm"

export type TxLike = {
  insert: Db["insert"]
  select: Db["select"]
  update: Db["update"]
  delete: Db["delete"]
}

export function isUniqueViolation(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: string }).code === "23505"
  )
}

export async function allocateShortId(
  tx: TxLike,
  orgId: string
): Promise<string> {
  for (let attempt = 0; attempt < 16; attempt++) {
    const shortId = generateQuoteShortId()
    const [existing] = await tx
      .select({ id: quoteRecords.id })
      .from(quoteRecords)
      .where(
        and(eq(quoteRecords.orgId, orgId), eq(quoteRecords.shortId, shortId))
      )
      .limit(1)
    if (!existing) return shortId
  }
  throw new Error("failed to allocate quote short_id")
}

export async function appendEvent(
  tx: TxLike,
  input: {
    orgId: string
    quoteId: string
    type: string
    actorUserId?: string | null
    payload?: JsonObject | null
  }
) {
  await tx.insert(quoteEvents).values({
    orgId: input.orgId,
    quoteId: input.quoteId,
    type: input.type,
    actorUserId: input.actorUserId ?? null,
    payload: input.payload ?? null,
  })
}

export function parseOptionalDate(
  value: Date | string | null | undefined,
  fallback: Date | null = null
): Date | null {
  if (value === undefined) return fallback
  if (value == null || value === "") return null
  if (value instanceof Date) return value
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

export const QUOTE_ENTITY_TYPE = "quote"
