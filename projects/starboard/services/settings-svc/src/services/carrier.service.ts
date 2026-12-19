import type { VaultPort } from "@workspace/vault"

import type { CarrierDao } from "../dao/carrier.dao"

export type CarrierListItem = {
  id: string
  slug: string
  name: string
  type: string
  sortOrder: number
  configured: boolean
  configuredAt: string | null
  username: string | null
}

export type CarrierCredentialsInput = {
  username: string
  password: string
}

type VaultCredentialPayload = {
  username?: string
  password?: string
}

function vaultPathFor(organizationId: string, carrierSlug: string): string {
  return `organizations/${organizationId}/carriers/${carrierSlug}`
}

function parseUsername(secret: string | null): string | null {
  if (!secret) return null
  try {
    const parsed = JSON.parse(secret) as VaultCredentialPayload
    const username = parsed.username?.trim()
    return username ? username : null
  } catch {
    return null
  }
}

export class CarrierService {
  constructor(
    private readonly dao: CarrierDao,
    private readonly vault: VaultPort
  ) {}

  async listCarriers(organizationId: string): Promise<CarrierListItem[]> {
    const rows = await this.dao.listActiveWithOrgCredentials(organizationId)
    return Promise.all(
      rows.map(async (row) => {
        const username = row.credential
          ? parseUsername(await this.vault.getSecret(row.credential.vaultPath))
          : null
        return {
          id: row.id,
          slug: row.slug,
          name: row.name,
          type: row.type,
          sortOrder: row.sortOrder,
          configured: Boolean(row.credential),
          configuredAt: row.credential?.configuredAt?.toISOString() ?? null,
          username,
        }
      })
    )
  }

  async setCredentials(input: {
    organizationId: string
    userId: string
    slug: string
    credentials: CarrierCredentialsInput
  }): Promise<CarrierListItem> {
    const carrier = await this.dao.getActiveBySlug(input.slug)
    if (!carrier) {
      throw new CarrierServiceError("not_found", "Carrier not found")
    }

    const vaultPath = vaultPathFor(input.organizationId, carrier.slug)
    const secret = JSON.stringify({
      username: input.credentials.username,
      password: input.credentials.password,
    })

    await this.vault.setSecret(vaultPath, secret)

    const configuredAt = new Date()
    try {
      const credential = await this.dao.upsertOrgCredential({
        organizationId: input.organizationId,
        carrierSlug: carrier.slug,
        vaultPath,
        configuredAt,
        updatedByUserId: input.userId,
      })

      return {
        id: carrier.id,
        slug: carrier.slug,
        name: carrier.name,
        type: carrier.type,
        sortOrder: carrier.sortOrder,
        configured: true,
        configuredAt:
          credential.configuredAt?.toISOString() ?? configuredAt.toISOString(),
        username: input.credentials.username,
      }
    } catch (err) {
      try {
        await this.vault.deleteSecret(vaultPath)
      } catch {
        // Best-effort rollback so a retry can rewrite the same path.
      }
      throw err
    }
  }

  async clearCredentials(input: {
    organizationId: string
    slug: string
  }): Promise<CarrierListItem> {
    const carrier = await this.dao.getActiveBySlug(input.slug)
    if (!carrier) {
      throw new CarrierServiceError("not_found", "Carrier not found")
    }

    const existing = await this.dao.getOrgCredential(
      input.organizationId,
      carrier.slug
    )
    const vaultPath =
      existing?.vaultPath ?? vaultPathFor(input.organizationId, carrier.slug)

    await this.vault.deleteSecret(vaultPath)
    if (existing) {
      await this.dao.deleteOrgCredential(input.organizationId, carrier.slug)
    }

    return {
      id: carrier.id,
      slug: carrier.slug,
      name: carrier.name,
      type: carrier.type,
      sortOrder: carrier.sortOrder,
      configured: false,
      configuredAt: null,
      username: null,
    }
  }
}

export class CarrierServiceError extends Error {
  constructor(
    readonly code: "not_found",
    message: string
  ) {
    super(message)
    this.name = "CarrierServiceError"
  }
}
