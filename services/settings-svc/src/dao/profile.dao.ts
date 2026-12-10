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
  update(
    userId: string,
    patch: ProfileUpdate
  ): Promise<ProfileRecord | null>
  setImage(userId: string, image: string | null): Promise<ProfileRecord | null>
}
