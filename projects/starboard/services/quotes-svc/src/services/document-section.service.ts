import {
  missingDefaultSectionSeeds,
  seedSectionDocument,
  type SectionDocument,
} from "@workspace/documents"
import type { JsonObject } from "@workspace/module-kit"

import type {
  DocumentSectionDao,
  DocumentSectionRecord,
} from "../dao/document-section.dao"
import type { BookingPackCatalogService } from "./booking-pack-catalog.service"
import { parsePackKind, resolvePack } from "./document-pack"
import { DocumentTemplateServiceError } from "./document-template.service"
import type { PackCatalogService } from "./pack-catalog.service"

function asSection(value: unknown, collectionKey: string): SectionDocument {
  if (
    typeof value === "object" &&
    value !== null &&
    Array.isArray((value as SectionDocument).header) &&
    Array.isArray((value as SectionDocument).row)
  ) {
    return value as SectionDocument
  }
  return seedSectionDocument(collectionKey, [])
}

function serialize(row: DocumentSectionRecord) {
  return {
    id: row.id,
    orgId: row.orgId,
    packKind: row.packKind,
    packId: row.packId,
    collectionKey: row.collectionKey,
    name: row.name,
    document: asSection(row.document, row.collectionKey),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export class DocumentSectionService {
  constructor(
    private readonly dao: DocumentSectionDao,
    private readonly packs: PackCatalogService,
    private readonly bookingPacks: BookingPackCatalogService
  ) {}

  async list(orgId: string, packKindRaw?: string, packId?: string) {
    const resolved = await resolvePack(
      this.packs,
      this.bookingPacks,
      orgId,
      parsePackKind(packKindRaw),
      packId
    )
    let rows = await this.dao.list(orgId, resolved.packKind, resolved.packId)
    const missing = missingDefaultSectionSeeds(
      rows,
      resolved.packKind,
      resolved.pack
    )
    if (missing.length > 0) {
      for (const seed of missing) {
        await this.dao.insert({
          orgId,
          packKind: resolved.packKind,
          packId: resolved.packId,
          collectionKey: seed.collectionKey,
          name: seed.name,
          document: JSON.parse(JSON.stringify(seed.document)) as JsonObject,
        })
      }
      rows = await this.dao.list(orgId, resolved.packKind, resolved.packId)
    }
    return rows.map(serialize)
  }

  async get(orgId: string, id: string) {
    const row = await this.dao.get(orgId, id)
    if (!row) {
      throw new DocumentTemplateServiceError("not_found", "Section not found")
    }
    return serialize(row)
  }

  async create(
    orgId: string,
    input: {
      name: string
      collectionKey: string
      packKind?: string
      packId?: string
      document?: SectionDocument
    }
  ) {
    const resolved = await resolvePack(
      this.packs,
      this.bookingPacks,
      orgId,
      parsePackKind(input.packKind),
      input.packId
    )
    const name = input.name.trim()
    const collectionKey = input.collectionKey.trim()
    if (!name || !collectionKey) {
      throw new DocumentTemplateServiceError(
        "invalid",
        "Name and collection are required"
      )
    }
    const row = await this.dao.insert({
      orgId,
      packKind: resolved.packKind,
      packId: resolved.packId,
      collectionKey,
      name,
      document: JSON.parse(
        JSON.stringify(input.document ?? seedSectionDocument(collectionKey, []))
      ) as JsonObject,
    })
    return serialize(row)
  }

  async update(
    orgId: string,
    id: string,
    input: { name?: string; document?: SectionDocument }
  ) {
    const current = await this.dao.get(orgId, id)
    if (!current) {
      throw new DocumentTemplateServiceError("not_found", "Section not found")
    }
    const row = await this.dao.update(orgId, id, {
      name: input.name?.trim() || current.name,
      document: input.document
        ? (JSON.parse(JSON.stringify(input.document)) as JsonObject)
        : undefined,
    })
    if (!row) {
      throw new DocumentTemplateServiceError("not_found", "Section not found")
    }
    return serialize(row)
  }

  async remove(orgId: string, id: string) {
    const current = await this.dao.get(orgId, id)
    if (!current) {
      throw new DocumentTemplateServiceError("not_found", "Section not found")
    }
    await this.dao.delete(orgId, id)
  }
}
