import { createHash, randomBytes } from "node:crypto"

import { apiKeys, type Db } from "@workspace/db"
import { and, eq, isNull } from "drizzle-orm"

export type ApiKeyRecord = {
  id: string
  prefix: string
  tenantId: string
  name: string
  createdAt: Date
  revokedAt: Date | null
}

export type CreatedApiKey = ApiKeyRecord & { key: string }

function hashKey(key: string): string {
  return createHash("sha256").update(key).digest("hex")
}

export class ApiKeyStore {
  constructor(private readonly db: Db) {}

  async create(input: {
    tenantId: string
    name?: string
  }): Promise<CreatedApiKey> {
    const key = `sb_${randomBytes(24).toString("base64url")}`
    const prefix = key.slice(0, 10)
    const [row] = await this.db
      .insert(apiKeys)
      .values({
        keyHash: hashKey(key),
        prefix,
        tenantId: input.tenantId,
        name: input.name ?? "default",
      })
      .returning()
    if (!row) throw new Error("api_key_create_failed")
    return {
      id: row.id,
      prefix: row.prefix,
      tenantId: row.tenantId,
      name: row.name,
      createdAt: row.createdAt,
      revokedAt: row.revokedAt,
      key,
    }
  }

  async list(tenantId?: string): Promise<ApiKeyRecord[]> {
    const rows = tenantId
      ? await this.db
          .select()
          .from(apiKeys)
          .where(eq(apiKeys.tenantId, tenantId))
      : await this.db.select().from(apiKeys)
    return rows.map((r) => ({
      id: r.id,
      prefix: r.prefix,
      tenantId: r.tenantId,
      name: r.name,
      createdAt: r.createdAt,
      revokedAt: r.revokedAt,
    }))
  }

  async revoke(id: string): Promise<boolean> {
    const [row] = await this.db
      .update(apiKeys)
      .set({ revokedAt: new Date() })
      .where(and(eq(apiKeys.id, id), isNull(apiKeys.revokedAt)))
      .returning()
    return Boolean(row)
  }

  async lookupTenantId(bearerKey: string): Promise<string | null> {
    const [row] = await this.db
      .select({ tenantId: apiKeys.tenantId })
      .from(apiKeys)
      .where(
        and(eq(apiKeys.keyHash, hashKey(bearerKey)), isNull(apiKeys.revokedAt))
      )
      .limit(1)
    return row?.tenantId ?? null
  }
}
