import type { ProfileUpdate } from "../dao/profile.dao"
import type { ProfileService, ProfileView } from "../services/profile.service"

export class ProfileManager {
  constructor(private readonly profileService: ProfileService) {}

  getProfile(userId: string): Promise<ProfileView | null> {
    return this.profileService.getProfile(userId)
  }

  updateProfile(userId: string, patch: ProfileUpdate): Promise<ProfileView> {
    return this.profileService.updateProfile(userId, patch)
  }

  uploadAvatar(input: {
    userId: string
    bytes: Uint8Array
    contentType: string
  }): Promise<ProfileView> {
    return this.profileService.uploadAvatar(input)
  }

  removeAvatar(userId: string): Promise<ProfileView> {
    return this.profileService.removeAvatar(userId)
  }
}
