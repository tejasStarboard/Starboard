import {
  carriers,
  organizationCarrierCredentials,
} from "@workspace/db/schema/carriers"
import type { Db } from "@workspace/db"
import { and, asc, eq } from "drizzle-orm"

import type {
  CarrierCatalogRecord,
  CarrierDao,
  CarrierWithOrgCredential,
  OrganizationCarrierCredentialRecord,
  UpsertOrganizationCarrierCredentialInput,
} from "./carrier.dao"

const carrierColumns = {
  id: carriers.id,
  slug: carriers.slug,
  name: carriers.name,
  type: carriers.type,
  sortOrder: carriers.sortOrder,
  isActive: carriers.isActive,
} as const

function mapCarrier(row: {
  id: string
  slug: string
  name: string
  type: string
  sortOrder: number
  isActive: boolean
}): CarrierCatalogRecord {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    type: row.type,
    sortOrder: row.sortOrder,
    isActive: row.isActive,
  }
}

function mapCredential(row: {
  id: string
  organizationId: string
  carrierId: string
  vaultPath: string
  configuredAt: Date | null
  updatedByUserId: string | null
}): OrganizationCarrierCredentialRecord {
  return {
    id: row.id,
    organizationId: row.organizationId,
    carrierId: row.carrierId,
    vaultPath: row.vaultPath,
    configuredAt: row.configuredAt,
    updatedByUserId: row.updatedByUserId,
  }
}

export class DrizzleCarrierDao implements CarrierDao {
  constructor(private readonly db: Db) {}

  async listActiveWithOrgCredentials(
    organizationId: string
  ): Promise<CarrierWithOrgCredential[]> {
    const rows = await this.db
      .select({
        carrier: carrierColumns,
        credential: {
          id: organizationCarrierCredentials.id,
          organizationId: organizationCarrierCredentials.organizationId,
          carrierId: organizationCarrierCredentials.carrierId,
          vaultPath: organizationCarrierCredentials.vaultPath,
          configuredAt: organizationCarrierCredentials.configuredAt,
          updatedByUserId: organizationCarrierCredentials.updatedByUserId,
        },
      })
      .from(carriers)
      .leftJoin(
        organizationCarrierCredentials,
        and(
          eq(organizationCarrierCredentials.carrierId, carriers.id),
          eq(organizationCarrierCredentials.organizationId, organizationId)
        )
      )
      .where(eq(carriers.isActive, true))
      .orderBy(asc(carriers.sortOrder), asc(carriers.name))

    return rows.map((row) => ({
      ...mapCarrier(row.carrier),
      credential: row.credential?.id ? mapCredential(row.credential) : null,
    }))
  }

  async getActiveBySlug(slug: string): Promise<CarrierCatalogRecord | null> {
    const [row] = await this.db
      .select(carrierColumns)
      .from(carriers)
      .where(and(eq(carriers.slug, slug), eq(carriers.isActive, true)))
      .limit(1)
    return row ? mapCarrier(row) : null
  }

  async getOrgCredential(
    organizationId: string,
    carrierId: string
  ): Promise<OrganizationCarrierCredentialRecord | null> {
    const [row] = await this.db
      .select({
        id: organizationCarrierCredentials.id,
        organizationId: organizationCarrierCredentials.organizationId,
        carrierId: organizationCarrierCredentials.carrierId,
        vaultPath: organizationCarrierCredentials.vaultPath,
        configuredAt: organizationCarrierCredentials.configuredAt,
        updatedByUserId: organizationCarrierCredentials.updatedByUserId,
      })
      .from(organizationCarrierCredentials)
      .where(
        and(
          eq(organizationCarrierCredentials.organizationId, organizationId),
          eq(organizationCarrierCredentials.carrierId, carrierId)
        )
      )
      .limit(1)
    return row ? mapCredential(row) : null
  }

  async upsertOrgCredential(
    input: UpsertOrganizationCarrierCredentialInput
  ): Promise<OrganizationCarrierCredentialRecord> {
    const [row] = await this.db
      .insert(organizationCarrierCredentials)
      .values({
        organizationId: input.organizationId,
        carrierId: input.carrierId,
        vaultPath: input.vaultPath,
        configuredAt: input.configuredAt,
        updatedByUserId: input.updatedByUserId,
        updatedAt: input.configuredAt,
      })
      .onConflictDoUpdate({
        target: [
          organizationCarrierCredentials.organizationId,
          organizationCarrierCredentials.carrierId,
        ],
        set: {
          vaultPath: input.vaultPath,
          configuredAt: input.configuredAt,
          updatedByUserId: input.updatedByUserId,
          updatedAt: input.configuredAt,
        },
      })
      .returning({
        id: organizationCarrierCredentials.id,
        organizationId: organizationCarrierCredentials.organizationId,
        carrierId: organizationCarrierCredentials.carrierId,
        vaultPath: organizationCarrierCredentials.vaultPath,
        configuredAt: organizationCarrierCredentials.configuredAt,
        updatedByUserId: organizationCarrierCredentials.updatedByUserId,
      })

    if (!row) {
      throw new Error("Failed to upsert organization carrier credentials")
    }
    return mapCredential(row)
  }

  async deleteOrgCredential(
    organizationId: string,
    carrierId: string
  ): Promise<OrganizationCarrierCredentialRecord | null> {
    const [row] = await this.db
      .delete(organizationCarrierCredentials)
      .where(
        and(
          eq(organizationCarrierCredentials.organizationId, organizationId),
          eq(organizationCarrierCredentials.carrierId, carrierId)
        )
      )
      .returning({
        id: organizationCarrierCredentials.id,
        organizationId: organizationCarrierCredentials.organizationId,
        carrierId: organizationCarrierCredentials.carrierId,
        vaultPath: organizationCarrierCredentials.vaultPath,
        configuredAt: organizationCarrierCredentials.configuredAt,
        updatedByUserId: organizationCarrierCredentials.updatedByUserId,
      })
    return row ? mapCredential(row) : null
  }
}
