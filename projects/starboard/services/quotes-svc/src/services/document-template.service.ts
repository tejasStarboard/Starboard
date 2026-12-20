import {
  asCanvasDocument,
  canvasTemplateDocument,
  emptyCanvasDocument,
  isCanvasDocument,
  missingDefaultSectionSeeds,
  seedBookingCanvasDocument,
  seedQuoteCanvasDocument,
  type TemplateDocument,
} from "@workspace/documents"
import type { JsonObject } from "@workspace/module-kit"
import type { PackCatalog } from "@workspace/quotes"

import type { DocumentSectionDao } from "../dao/document-section.dao"
import type {
  DocumentPackKind,
  DocumentTemplateDao,
  DocumentTemplateRecord,
} from "../dao/document-template.dao"
import type { BookingPackCatalogService } from "./booking-pack-catalog.service"
import { parsePackKind, resolvePack } from "./document-pack"
import type { PackCatalogService } from "./pack-catalog.service"

export class DocumentTemplateServiceError extends Error {
  constructor(
    readonly code: "not_found" | "invalid",
    message: string
  ) {
    super(message)
    this.name = "DocumentTemplateServiceError"
  }
}

function asDocument(value: unknown): TemplateDocument {
  if (typeof value === "object" && value !== null) {
    return value as TemplateDocument
  }
  return { ...emptyCanvasDocument(), blocks: [] }
}

function asJson(document: TemplateDocument): JsonObject {
  return JSON.parse(JSON.stringify(document)) as JsonObject
}

function serialize(row: DocumentTemplateRecord) {
  return {
    id: row.id,
    orgId: row.orgId,
    packKind: row.packKind,
    packId: row.packId,
    name: row.name,
    isDefault: row.isDefault,
    document: asDocument(row.document),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export class DocumentTemplateService {
  constructor(
    private readonly dao: DocumentTemplateDao,
    private readonly sections: DocumentSectionDao,
    private readonly packs: PackCatalogService,
    private readonly bookingPacks: BookingPackCatalogService
  ) {}

  async list(orgId: string, packKindRaw?: string, packId?: string) {
    const packKind = parsePackKind(packKindRaw)
    const resolved = await resolvePack(
      this.packs,
      this.bookingPacks,
      orgId,
      packKind,
      packId
    )
    await this.ensureLibrary(
      orgId,
      resolved.packKind,
      resolved.packId,
      resolved.pack
    )
    const rows = await this.dao.list(orgId, resolved.packKind, resolved.packId)
    const upgraded = await Promise.all(
      rows.map((row) => this.upgradeCanvas(row))
    )
    return upgraded.map(serialize)
  }

  async get(orgId: string, id: string) {
    const row = await this.dao.get(orgId, id)
    if (!row) {
      throw new DocumentTemplateServiceError("not_found", "Template not found")
    }
    return serialize(await this.upgradeCanvas(row))
  }

  async getDefault(orgId: string, packKindRaw?: string, packId?: string) {
    const packKind = parsePackKind(packKindRaw)
    const resolved = await resolvePack(
      this.packs,
      this.bookingPacks,
      orgId,
      packKind,
      packId
    )
    await this.ensureLibrary(
      orgId,
      resolved.packKind,
      resolved.packId,
      resolved.pack
    )
    const row = await this.dao.getDefault(
      orgId,
      resolved.packKind,
      resolved.packId
    )
    return row ? serialize(await this.upgradeCanvas(row)) : null
  }

  async create(
    orgId: string,
    input: {
      name: string
      packKind?: string
      packId?: string
      document?: TemplateDocument
    }
  ) {
    const packKind = parsePackKind(input.packKind)
    const resolved = await resolvePack(
      this.packs,
      this.bookingPacks,
      orgId,
      packKind,
      input.packId
    )
    const name = input.name.trim()
    if (!name) {
      throw new DocumentTemplateServiceError("invalid", "Name is required")
    }
    const sectionIds = await this.ensureLibrary(
      orgId,
      resolved.packKind,
      resolved.packId,
      resolved.pack
    )
    const existing = await this.dao.list(
      orgId,
      resolved.packKind,
      resolved.packId
    )
    const document =
      input.document ??
      canvasTemplateDocument(
        resolved.packKind === "booking"
          ? seedBookingCanvasDocument(sectionIds)
          : seedQuoteCanvasDocument(sectionIds)
      )
    const row = await this.dao.insert({
      orgId,
      packKind: resolved.packKind,
      packId: resolved.packId,
      name,
      isDefault: existing.length === 0,
      document: asJson(document),
    })
    return serialize(row)
  }

  async update(
    orgId: string,
    id: string,
    input: { name?: string; document?: TemplateDocument }
  ) {
    const current = await this.dao.get(orgId, id)
    if (!current) {
      throw new DocumentTemplateServiceError("not_found", "Template not found")
    }
    const row = await this.dao.update(orgId, id, {
      name: input.name?.trim() || current.name,
      document: input.document ? asJson(input.document) : undefined,
    })
    if (!row) {
      throw new DocumentTemplateServiceError("not_found", "Template not found")
    }
    return serialize(row)
  }

  async duplicate(orgId: string, id: string) {
    const current = await this.dao.get(orgId, id)
    if (!current) {
      throw new DocumentTemplateServiceError("not_found", "Template not found")
    }
    const row = await this.dao.insert({
      orgId,
      packKind: current.packKind,
      packId: current.packId,
      name: `${current.name} copy`,
      isDefault: false,
      document: current.document,
    })
    return serialize(row)
  }

  async markDefault(orgId: string, id: string) {
    const current = await this.dao.get(orgId, id)
    if (!current) {
      throw new DocumentTemplateServiceError("not_found", "Template not found")
    }
    await this.dao.clearDefault(orgId, current.packKind, current.packId)
    const row = await this.dao.update(orgId, id, { isDefault: true })
    if (!row) {
      throw new DocumentTemplateServiceError("not_found", "Template not found")
    }
    return serialize(row)
  }

  async remove(orgId: string, id: string) {
    const current = await this.dao.get(orgId, id)
    if (!current) {
      throw new DocumentTemplateServiceError("not_found", "Template not found")
    }
    await this.dao.delete(orgId, id)
    if (current.isDefault) {
      const remaining = await this.dao.list(
        orgId,
        current.packKind,
        current.packId
      )
      if (remaining[0]) {
        await this.dao.update(orgId, remaining[0].id, { isDefault: true })
      }
    }
  }

  private async ensureLibrary(
    orgId: string,
    packKind: DocumentPackKind,
    packId: string,
    pack: PackCatalog
  ): Promise<Record<string, string>> {
    let sections = await this.sections.list(orgId, packKind, packId)
    const missing = missingDefaultSectionSeeds(sections, packKind, pack)
    if (missing.length > 0) {
      for (const seed of missing) {
        await this.sections.insert({
          orgId,
          packKind,
          packId,
          collectionKey: seed.collectionKey,
          name: seed.name,
          document: JSON.parse(JSON.stringify(seed.document)) as JsonObject,
        })
      }
      sections = await this.sections.list(orgId, packKind, packId)
    }
    const ids: Record<string, string> = {}
    for (const section of sections) {
      ids[section.collectionKey] = section.id
    }
    const templates = await this.dao.list(orgId, packKind, packId)
    if (templates.length === 0) {
      await this.dao.insert({
        orgId,
        packKind,
        packId,
        name:
          packKind === "booking"
            ? `${pack.label} confirmation`
            : `${pack.label} proposal`,
        isDefault: true,
        document: asJson(
          canvasTemplateDocument(
            packKind === "booking"
              ? seedBookingCanvasDocument(ids)
              : seedQuoteCanvasDocument(ids)
          )
        ),
      })
    }
    return ids
  }

  private async upgradeCanvas(row: DocumentTemplateRecord) {
    const current = asDocument(row.document)
    if (isCanvasDocument(current) && (current.nodes?.length ?? 0) > 0) {
      return row
    }
    if (!row.isDefault) return row
    const pack = await resolvePack(
      this.packs,
      this.bookingPacks,
      row.orgId,
      row.packKind,
      row.packId
    )
    const ids = await this.ensureLibrary(
      row.orgId,
      row.packKind,
      row.packId,
      pack.pack
    )
    const next = await this.dao.update(row.orgId, row.id, {
      document: asJson(
        canvasTemplateDocument(
          row.packKind === "booking"
            ? seedBookingCanvasDocument(ids)
            : seedQuoteCanvasDocument(ids)
        )
      ),
    })
    return next ?? row
  }
}

export { asCanvasDocument }
