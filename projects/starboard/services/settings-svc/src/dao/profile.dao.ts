import { user, type UserRow } from "@workspace/db/auth-schema"
import type { Db } from "@workspace/db"
import { eq } from "drizzle-orm"

export type ProfileRecord = {
  id: string
  email: string
  name: string
  image: string | null
  timezone: string | null
  weekStartsOn: string | null
  notifyQuotes: boolean | null
  notifyTeam: boolean | null
  notifyProduct: boolean | null
}

export type ProfileUpdate = {
  name?: string
  timezone?: string | null
  weekStartsOn?: string | null
  notifyQuotes?: boolean | null
  notifyTeam?: boolean | null
  notifyProduct?: boolean | null
}

export interface ProfileDao {
  getById(userId: string): Promise<ProfileRecord | null>
  update(userId: string, patch: ProfileUpdate): Promise<ProfileRecord | null>
  setImage(userId: string, image: string | null): Promise<ProfileRecord | null>
}

type ProfileColumns = Pick<
  UserRow,
  | "id"
  | "email"
  | "name"
  | "image"
  | "timezone"
  | "weekStartsOn"
  | "notifyQuotes"
  | "notifyTeam"
  | "notifyProduct"
>

const profileColumns = {
  id: user.id,
  email: user.email,
  name: user.name,
  image: user.image,
  timezone: user.timezone,
  weekStartsOn: user.weekStartsOn,
  notifyQuotes: user.notifyQuotes,
  notifyTeam: user.notifyTeam,
  notifyProduct: user.notifyProduct,
} as const

function mapRow(row: ProfileColumns): ProfileRecord {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    image: row.image,
    timezone: row.timezone,
    weekStartsOn: row.weekStartsOn,
    notifyQuotes: row.notifyQuotes,
    notifyTeam: row.notifyTeam,
    notifyProduct: row.notifyProduct,
  }
}

export const ProfileDao = class implements ProfileDao {
  constructor(private readonly db: Db) {}

  async getById(userId: string): Promise<ProfileRecord | null> {
    const [row] = await this.db
      .select(profileColumns)
      .from(user)
      .where(eq(user.id, userId))
      .limit(1)
    return row ? mapRow(row) : null
  }

  async update(
    userId: string,
    patch: ProfileUpdate
  ): Promise<ProfileRecord | null> {
    const [row] = await this.db
      .update(user)
      .set(patch)
      .where(eq(user.id, userId))
      .returning(profileColumns)
    return row ? mapRow(row) : null
  }

  async setImage(
    userId: string,
    image: string | null
  ): Promise<ProfileRecord | null> {
    const [row] = await this.db
      .update(user)
      .set({ image })
      .where(eq(user.id, userId))
      .returning(profileColumns)
    return row ? mapRow(row) : null
  }
}
