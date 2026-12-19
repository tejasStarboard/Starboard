import type { StoragePort } from "@workspace/storage"

import type {
  CompanyDao,
  CompanyRecord,
  CompanyUpdate,
} from "../dao/company.dao"

const MAX_IMAGE_BYTES = 50 * 1024
const ACCEPTED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
])

const EXT_BY_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
}

export type CompanyView = {
  id: string
  name: string
  slug: string
  legalName: string
  website: string
  phone: string
  taxId: string
  addressLine1: string
  addressLine2: string
  zip: string
  city: string
  state: string
  country: string
  logoKey: string | null
  logoUrl: string | null
}

export class CompanyService {
  constructor(
    private readonly dao: CompanyDao,
    private readonly storage: StoragePort
  ) {}

  async getCompany(organizationId: string): Promise<CompanyView | null> {
    const record = await this.dao.getById(organizationId)
    if (!record) return null
    return this.toView(record)
  }

  async updateCompany(
    organizationId: string,
    patch: CompanyUpdate
  ): Promise<CompanyView> {
    const updated = await this.dao.update(organizationId, patch)
    if (!updated) {
      throw new CompanyServiceError("not_found", "Organization not found")
    }
    return this.toView(updated)
  }

  async uploadLogo(input: {
    organizationId: string
    bytes: Uint8Array
    contentType: string
  }): Promise<CompanyView> {
    const { organizationId, bytes, contentType } = input

    if (!ACCEPTED_IMAGE_TYPES.has(contentType)) {
      throw new CompanyServiceError(
        "invalid_type",
        "Use a JPEG, PNG, GIF, or WebP image"
      )
    }
    if (bytes.byteLength === 0) {
      throw new CompanyServiceError("invalid_file", "Image file is empty")
    }
    if (bytes.byteLength > MAX_IMAGE_BYTES) {
      throw new CompanyServiceError(
        "too_large",
        "Image must be 50 KB or smaller"
      )
    }

    const current = await this.dao.getById(organizationId)
    if (!current) {
      throw new CompanyServiceError("not_found", "Organization not found")
    }

    const ext = EXT_BY_TYPE[contentType] ?? "bin"
    const key = `logos/${organizationId}/${Date.now()}.${ext}`

    await this.storage.putObject(key, bytes, contentType)
    const updated = await this.dao.setLogo(organizationId, key)
    if (!updated) {
      throw new CompanyServiceError("not_found", "Organization not found")
    }

    if (current.logo && current.logo !== key) {
      try {
        await this.storage.deleteObject(current.logo)
      } catch {
        // Best-effort cleanup of the previous object.
      }
    }

    return this.toView(updated)
  }

  async removeLogo(organizationId: string): Promise<CompanyView> {
    const current = await this.dao.getById(organizationId)
    if (!current) {
      throw new CompanyServiceError("not_found", "Organization not found")
    }

    const updated = await this.dao.setLogo(organizationId, null)
    if (!updated) {
      throw new CompanyServiceError("not_found", "Organization not found")
    }

    if (current.logo) {
      try {
        await this.storage.deleteObject(current.logo)
      } catch {
        // Best-effort cleanup.
      }
    }

    return this.toView(updated)
  }

  private async toView(record: CompanyRecord): Promise<CompanyView> {
    const logoUrl = record.logo
      ? await this.storage.getSignedGetUrl(record.logo, 60 * 60)
      : null
    return {
      id: record.id,
      name: record.name,
      slug: record.slug,
      legalName: record.legalName ?? "",
      website: record.website ?? "",
      phone: record.phone ?? "",
      taxId: record.taxId ?? "",
      addressLine1: record.addressLine1 ?? "",
      addressLine2: record.addressLine2 ?? "",
      zip: record.zip ?? "",
      city: record.city ?? "",
      state: record.state ?? "",
      country: record.country ?? "",
      logoKey: record.logo,
      logoUrl,
    }
  }
}

export class CompanyServiceError extends Error {
  constructor(
    readonly code: "invalid_type" | "invalid_file" | "too_large" | "not_found",
    message: string
  ) {
    super(message)
    this.name = "CompanyServiceError"
  }
}
