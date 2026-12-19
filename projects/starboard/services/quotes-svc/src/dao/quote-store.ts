import type { EntityHistoryPort } from "@workspace/audit"
import type { Db } from "@workspace/db"
import type { JsonObject } from "@workspace/module-kit"

import { assembleDetailForTx, assembleDetailTx } from "./quote-assemble"
import { writeSnapshotContent } from "./quote-content"
import { detailToSnapshot } from "./quote-history"
import { QUOTE_ENTITY_TYPE, type TxLike } from "./quote-tx"
import type { QuoteDetail } from "./quote.types"

export class QuoteStore {
  constructor(
    readonly db: Db,
    readonly history: EntityHistoryPort
  ) {}

  assembleDetailTx = assembleDetailTx
  assembleDetailForTx = assembleDetailForTx
  writeSnapshotContent = writeSnapshotContent

  async appendHistory(
    tx: TxLike,
    input: {
      orgId: string
      quoteId: string
      type: string
      actorUserId?: string | null
      payload?: JsonObject | null
      before: QuoteDetail | null
      after: QuoteDetail
    }
  ) {
    await this.history.record(
      {
        orgId: input.orgId,
        entityType: QUOTE_ENTITY_TYPE,
        entityId: input.quoteId,
        action: input.type,
        actor: input.actorUserId ?? null,
        payload: input.payload ?? null,
        before: input.before == null ? null : detailToSnapshot(input.before),
        after: detailToSnapshot(input.after),
      },
      tx
    )
  }
}
