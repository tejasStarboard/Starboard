import {
  BuildingsIcon,
  InvoiceIcon,
  UsersIcon,
  type Icon,
} from "@phosphor-icons/react"

import {
  getSectionMeta,
  settingsSectionUrl,
  type SettingsSectionId,
} from "@/lib/settings-meta"

export type SettingsNavItem = {
  title: string
  url: string
}

export type SettingsNavGroup = {
  title: string
  icon: Icon
  items: SettingsNavItem[]
}

export type SettingsSecondaryItem = {
  title: string
  url: string
  icon: Icon
}

function navItem(section: SettingsSectionId): SettingsNavItem {
  return {
    title: getSectionMeta(section).title,
    url: settingsSectionUrl(section),
  }
}

/** Sections follow the divider groups from the legacy settings tab bar. */
export const navMain: SettingsNavGroup[] = [
  {
    title: "Organization",
    icon: BuildingsIcon,
    items: [
      navItem("profile"),
      navItem("company"),
      navItem("operations"),
      navItem("financial"),
      navItem("carriers"),
      navItem("front"),
    ],
  },
  {
    title: "Products",
    icon: InvoiceIcon,
    items: [
      navItem("quote-tool"),
      navItem("starboard-network"),
      navItem("email-agent"),
    ],
  },
  {
    title: "Workspace",
    icon: UsersIcon,
    items: [
      navItem("billing"),
      navItem("usage"),
      navItem("team"),
      navItem("developer-settings"),
    ],
  },
]

const changeLog = getSectionMeta("change-log")

export const navSecondary: SettingsSecondaryItem[] = [
  {
    title: changeLog.title,
    url: settingsSectionUrl("change-log"),
    icon: changeLog.icon,
  },
]
