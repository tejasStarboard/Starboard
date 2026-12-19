import {
  emptyDocument,
  seedProposalDocument,
  withProposalBlocks,
  type TemplateDocument,
} from "@workspace/documents"
import type { JsonObject } from "@workspace/module-kit"
import { FREIGHT_PACK_ID } from "@workspace/quotes"

import type {
  DocumentTemplateDao,
  DocumentTemplateRecord,
} from "../dao/document-template.dao"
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
  if (
    typeof value === "object" &&
    value !== null &&
    Array.isArray((value as TemplateDocument).blocks)
  ) {
    return value as TemplateDocument
  }
  return emptyDocument()
}

function asJson(document: TemplateDocument): JsonObject {
  return JSON.parse(JSON.stringify(document)) as JsonObject
}

function serialize(row: DocumentTemplateRecord) {
  return {
    id: row.id,
    orgId: row.orgId,
    packId: row.packId,
    name: row.name,
    isDefault: row.isDefault,
    document: asDocument(row.document),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

function needsProposalUpgrade(row: DocumentTemplateRecord): boolean {
  if (!row.isDefault) return false
  const document = asDocument(row.document)
  if (document.layout !== "proposal") return true
  return document.blocks.length === 0
}

export class DocumentTemplateService {
  constructor(
    private readonly dao: DocumentTemplateDao,
    private readonly packs: PackCatalogService
  ) {}

  async list(orgId: string, packId?: string) {
    const pack = await this.packs.getInstalled(orgId)
    const resolvedPackId = packId?.trim() || pack.id || FREIGHT_PACK_ID
    let rows = await this.dao.list(orgId, resolvedPackId)
    if (rows.length === 0) {
      await this.seedDefault(orgId, resolvedPackId)
      rows = await this.dao.list(orgId, resolvedPackId)
    }
    const upgraded = await Promise.all(
      rows.map((row) => this.upgradeDefault(row))
    )
    return upgraded.map(serialize)
  }

  async get(orgId: string, id: string) {
    const row = await this.dao.get(orgId, id)
    if (!row) {
      throw new DocumentTemplateServiceError("not_found", "Template not found")
    }
    return serialize(await this.upgradeDefault(row))
  }

  async getDefault(orgId: string, packId?: string) {
    const pack = await this.packs.getInstalled(orgId)
    const resolvedPackId = packId?.trim() || pack.id || FREIGHT_PACK_ID
    let row = await this.dao.getDefault(orgId, resolvedPackId)
    if (!row) {
      const existing = await this.dao.list(orgId, resolvedPackId)
      if (existing.length === 0) {
        await this.seedDefault(orgId, resolvedPackId)
        row = await this.dao.getDefault(orgId, resolvedPackId)
      }
    }
    return row ? serialize(await this.upgradeDefault(row)) : null
  }

  async create(
    orgId: string,
    input: { name: string; packId?: string; document?: TemplateDocument }
  ) {
    const pack = await this.packs.getInstalled(orgId)
    const packId = input.packId?.trim() || pack.id
    const name = input.name.trim()
    if (!name) {
      throw new DocumentTemplateServiceError("invalid", "Name is required")
    }
    const existing = await this.dao.list(orgId, packId)
    const document = input.document ?? seedProposalDocument()
    const row = await this.dao.insert({
      orgId,
      packId,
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
    await this.dao.clearDefault(orgId, current.packId)
    const row = await this.dao.update(orgId, id, { isDefault: true })
    if (!row) {
      throw new DocumentTemplateServiceError("not_found", "Template not found")
    }
    return serialize(await this.upgradeDefault(row))
  }

  async remove(orgId: string, id: string) {
    const current = await this.dao.get(orgId, id)
    if (!current) {
      throw new DocumentTemplateServiceError("not_found", "Template not found")
    }
    await this.dao.delete(orgId, id)
    if (current.isDefault) {
      const remaining = await this.dao.list(orgId, current.packId)
      if (remaining[0]) {
        await this.dao.update(orgId, remaining[0].id, { isDefault: true })
      }
    }
  }

  private async seedDefault(orgId: string, packId: string) {
    const pack = await this.packs.getPack(orgId, packId)
    await this.dao.insert({
      orgId,
      packId,
      name: `${pack.label} proposal`,
      isDefault: true,
      document: asJson(seedProposalDocument()),
    })
  }

  private async upgradeDefault(row: DocumentTemplateRecord) {
    if (!needsProposalUpgrade(row)) return row
    const current = asDocument(row.document)
    const seeded = seedProposalDocument()
    const nextDocument =
      current.layout === "proposal"
        ? withProposalBlocks({
            ...current,
            terms: current.terms?.trim() || seeded.terms,
          })
        : {
            ...seeded,
            terms: current.terms?.trim() || seeded.terms,
          }
    const next = await this.dao.update(row.orgId, row.id, {
      document: asJson(nextDocument),
    })
    return next ?? row
  }
}
