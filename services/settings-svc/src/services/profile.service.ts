import type { StoragePort } from "@workspace/storage"

import type {
  ProfileDao,
  ProfileRecord,
  ProfileUpdate,
} from "../dao/profile.dao"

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

export type ProfileView = {
  id: string
  email: string
  name: string
  timezone: string
  weekStartsOn: "monday" | "sunday"
  notifyQuotes: boolean
  notifyTeam: boolean
  notifyProduct: boolean
  imageKey: string | null
  imageUrl: string | null
}

export class ProfileService {
  constructor(
    private readonly dao: ProfileDao,
    private readonly storage: StoragePort
  ) {}

  async getProfile(userId: string): Promise<ProfileView | null> {
    const record = await this.dao.getById(userId)
    if (!record) return null
    return this.toView(record)
  }

  async updateProfile(
    userId: string,
    patch: ProfileUpdate
  ): Promise<ProfileView> {
    const updated = await this.dao.update(userId, patch)
    if (!updated) {
      throw new ProfileServiceError("not_found", "User not found")
    }
    return this.toView(updated)
  }

  async uploadAvatar(input: {
    userId: string
    bytes: Uint8Array
    contentType: string
  }): Promise<ProfileView> {
    const { userId, bytes, contentType } = input

    if (!ACCEPTED_IMAGE_TYPES.has(contentType)) {
      throw new ProfileServiceError(
        "invalid_type",
        "Use a JPEG, PNG, GIF, or WebP image"
      )
    }
    if (bytes.byteLength === 0) {
      throw new ProfileServiceError("invalid_file", "Image file is empty")
    }
    if (bytes.byteLength > MAX_IMAGE_BYTES) {
      throw new ProfileServiceError(
        "too_large",
        "Image must be 50 KB or smaller"
      )
    }

    const current = await this.dao.getById(userId)
    if (!current) {
      throw new ProfileServiceError("not_found", "User not found")
    }

    const ext = EXT_BY_TYPE[contentType] ?? "bin"
    const key = `avatars/${userId}/${Date.now()}.${ext}`

    await this.storage.putObject(key, bytes, contentType)
    const updated = await this.dao.setImage(userId, key)
    if (!updated) {
      throw new ProfileServiceError("not_found", "User not found")
    }

    if (current.image && current.image !== key) {
      try {
        await this.storage.deleteObject(current.image)
      } catch {
        // Best-effort cleanup of the previous object.
      }
    }

    return this.toView(updated)
  }

  async removeAvatar(userId: string): Promise<ProfileView> {
    const current = await this.dao.getById(userId)
    if (!current) {
      throw new ProfileServiceError("not_found", "User not found")
    }

    const updated = await this.dao.setImage(userId, null)
    if (!updated) {
      throw new ProfileServiceError("not_found", "User not found")
    }

    if (current.image) {
      try {
        await this.storage.deleteObject(current.image)
      } catch {
        // Best-effort cleanup.
      }
    }

    return this.toView(updated)
  }

  private async toView(record: ProfileRecord): Promise<ProfileView> {
    const imageUrl = record.image
      ? await this.storage.getSignedGetUrl(record.image, 60 * 60)
      : null
    return {
      id: record.id,
      email: record.email,
      name: record.name,
      timezone: record.timezone ?? "UTC",
      weekStartsOn:
        record.weekStartsOn === "sunday" || record.weekStartsOn === "monday"
          ? record.weekStartsOn
          : "monday",
      notifyQuotes: record.notifyQuotes ?? true,
      notifyTeam: record.notifyTeam ?? true,
      notifyProduct: record.notifyProduct ?? false,
      imageKey: record.image,
      imageUrl,
    }
  }
}

export class ProfileServiceError extends Error {
  constructor(
    readonly code: "invalid_type" | "invalid_file" | "too_large" | "not_found",
    message: string
  ) {
    super(message)
    this.name = "ProfileServiceError"
  }
}
