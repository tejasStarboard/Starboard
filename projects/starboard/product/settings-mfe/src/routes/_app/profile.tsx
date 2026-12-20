import { createFileRoute } from "@tanstack/react-router"

import { ProfileView } from "@/components/profile-view"
import { SettingsPage } from "@/components/settings-page"
import { getSectionMeta } from "@/lib/settings-meta"

export const Route = createFileRoute("/_app/profile")({
  component: ProfileSettingsPage,
})

function ProfileSettingsPage() {
  return (
    <SettingsPage {...getSectionMeta("profile")}>
      <ProfileView />
    </SettingsPage>
  )
}
