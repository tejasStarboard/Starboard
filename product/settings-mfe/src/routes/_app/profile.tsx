import { UserIcon } from "@phosphor-icons/react"
import { createFileRoute } from "@tanstack/react-router"

import { ProfileView } from "@/components/profile-view"
import { SettingsPage } from "@/components/settings-page"

export const Route = createFileRoute("/_app/profile")({
  component: ProfileSettingsPage,
})

function ProfileSettingsPage() {
  return (
    <SettingsPage
      title="Profile"
      description="Your profile, preferences, and notification defaults."
      icon={UserIcon}
    >
      <ProfileView />
    </SettingsPage>
  )
}
