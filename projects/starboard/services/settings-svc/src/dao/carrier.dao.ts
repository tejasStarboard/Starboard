import {
  organizationCredentials,
  type OrganizationCredentialRow,
} from "@workspace/db/schema/credentials"
import type { Db } from "@workspace/db"
import { and, eq, sql } from "drizzle-orm"

import {
  getActiveCarrierBySlug,
  listActiveCarriers,
  type CarrierCatalogRecord,
} from "./carrier-catalog"

export type { CarrierCatalogRecord }

/** Starboard carrier portal logins store this kind in credential metadata. */
export const CARRIER_CREDENTIAL_KIND = "carrier"

export type OrganizationCarrierCredentialRecord = {
  id: string
  organizationId: string
  carrierSlug: string
  vaultPath: string
  configuredAt: Date | null
  updatedByUserId: string | null
}

export type CarrierWithOrgCredential = CarrierCatalogRecord & {
  credential: OrganizationCarrierCredentialRecord | null
}

export type UpsertOrganizationCarrierCredentialInput = {
  organizationId: string
  carrierSlug: string
  vaultPath: string
  configuredAt: Date
  updatedByUserId: string
}

export interface CarrierDao {
  listActiveWithOrgCredentials(
    organizationId: string
  ): Promise<CarrierWithOrgCredential[]>
  getActiveBySlug(slug: string): Promise<CarrierCatalogRecord | null>
  getOrgCredential(
    organizationId: string,
    carrierSlug: string
  ): Promise<OrganizationCarrierCredentialRecord | null>
  upsertOrgCredential(
    input: UpsertOrganizationCarrierCredentialInput
  ): Promise<OrganizationCarrierCredentialRecord>
  deleteOrgCredential(
    organizationId: string,
    carrierSlug: string
  ): Promise<OrganizationCarrierCredentialRecord | null>
}

type CredentialMetadata = OrganizationCredentialRow["metadata"]

type CredentialCatalogRow = Pick<
  OrganizationCredentialRow,
  | "id"
  | "organizationId"
  | "metadata"
  | "vaultPath"
  | "configuredAt"
  | "updatedByUserId"
>

function carrierMetadata(carrierSlug: string): CredentialMetadata {
  return { kind: CARRIER_CREDENTIAL_KIND, slug: carrierSlug }
}

function carrierSlugFromMetadata(metadata: CredentialMetadata): string | null {
  if (metadata.kind !== CARRIER_CREDENTIAL_KIND) return null
  const slug = metadata.slug
  return typeof slug === "string" && slug.trim() ? slug : null
}

function mapCredential(
  row: CredentialCatalogRow
): OrganizationCarrierCredentialRecord | null {
  const carrierSlug = carrierSlugFromMetadata(row.metadata)
  if (!carrierSlug) return null
  return {
    id: row.id,
    organizationId: row.organizationId,
    carrierSlug,
    vaultPath: row.vaultPath,
    configuredAt: row.configuredAt,
    updatedByUserId: row.updatedByUserId,
  }
}

const credentialColumns = {
  id: organizationCredentials.id,
  organizationId: organizationCredentials.organizationId,
  metadata: organizationCredentials.metadata,
  vaultPath: organizationCredentials.vaultPath,
  configuredAt: organizationCredentials.configuredAt,
  updatedByUserId: organizationCredentials.updatedByUserId,
} as const

function metadataContains(value: CredentialMetadata) {
  return sql`${organizationCredentials.metadata} @> ${JSON.stringify(value)}::jsonb`
}

function carrierCredentialWhere(organizationId: string, carrierSlug?: string) {
  const identity = carrierSlug
    ? carrierMetadata(carrierSlug)
    : { kind: CARRIER_CREDENTIAL_KIND }
  return and(
    eq(organizationCredentials.organizationId, organizationId),
    metadataContains(identity)
  )
}

export const CarrierDao = class implements CarrierDao {
  constructor(private readonly db: Db) {}

  async listActiveWithOrgCredentials(
    organizationId: string
  ): Promise<CarrierWithOrgCredential[]> {
    const rows = await this.db
      .select(credentialColumns)
      .from(organizationCredentials)
      .where(carrierCredentialWhere(organizationId))

    const bySlug = new Map<string, OrganizationCarrierCredentialRecord>()
    for (const row of rows) {
      const credential = mapCredential(row)
      if (credential) bySlug.set(credential.carrierSlug, credential)
    }

    return listActiveCarriers().map((carrier) => ({
      ...carrier,
      credential: bySlug.get(carrier.slug) ?? null,
    }))
  }

  async getActiveBySlug(slug: string): Promise<CarrierCatalogRecord | null> {
    return getActiveCarrierBySlug(slug)
  }

  async getOrgCredential(
    organizationId: string,
    carrierSlug: string
  ): Promise<OrganizationCarrierCredentialRecord | null> {
    const [row] = await this.db
      .select(credentialColumns)
      .from(organizationCredentials)
      .where(carrierCredentialWhere(organizationId, carrierSlug))
      .limit(1)
    return row ? mapCredential(row) : null
  }

  async upsertOrgCredential(
    input: UpsertOrganizationCarrierCredentialInput
  ): Promise<OrganizationCarrierCredentialRecord> {
    const [row] = await this.db
      .insert(organizationCredentials)
      .values({
        organizationId: input.organizationId,
        metadata: carrierMetadata(input.carrierSlug),
        vaultPath: input.vaultPath,
        configuredAt: input.configuredAt,
        updatedByUserId: input.updatedByUserId,
        updatedAt: input.configuredAt,
      })
      .onConflictDoUpdate({
        target: [
          organizationCredentials.organizationId,
          organizationCredentials.vaultPath,
        ],
        set: {
          metadata: carrierMetadata(input.carrierSlug),
          configuredAt: input.configuredAt,
          updatedByUserId: input.updatedByUserId,
          updatedAt: input.configuredAt,
        },
      })
      .returning(credentialColumns)

    const credential = row ? mapCredential(row) : null
    if (!credential) {
      throw new Error("Failed to upsert organization carrier credentials")
    }
    return credential
  }

  async deleteOrgCredential(
    organizationId: string,
    carrierSlug: string
  ): Promise<OrganizationCarrierCredentialRecord | null> {
    const [row] = await this.db
      .delete(organizationCredentials)
      .where(carrierCredentialWhere(organizationId, carrierSlug))
      .returning(credentialColumns)
    return row ? mapCredential(row) : null
  }
}
