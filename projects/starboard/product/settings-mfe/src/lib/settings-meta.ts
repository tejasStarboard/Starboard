import {
  BrowserIcon,
  BuildingsIcon,
  CalculatorIcon,
  ChartLineUpIcon,
  CodeIcon,
  CurrencyDollarIcon,
  EnvelopeSimpleIcon,
  FactoryIcon,
  InvoiceIcon,
  KeyIcon,
  NetworkIcon,
  NewspaperIcon,
  RobotIcon,
  UserIcon,
  UsersIcon,
  type Icon,
} from "@phosphor-icons/react"

export type SettingsSectionId =
  | "profile"
  | "company"
  | "operations"
  | "financial"
  | "quote-tool"
  | "carriers"
  | "starboard-network"
  | "billing"
  | "usage"
  | "team"
  | "email-agent"
  | "developer-settings"
  | "front"
  | "change-log"

export type SettingsSectionMeta = {
  title: string
  description: string
  icon: Icon
}

export const settingsSectionMeta: Record<
  SettingsSectionId,
  SettingsSectionMeta
> = {
  profile: {
    title: "Profile",
    description: "Your profile, preferences, and notification defaults.",
    icon: UserIcon,
  },
  company: {
    title: "Company",
    description: "Company branding, and business details.",
    icon: BuildingsIcon,
  },
  operations: {
    title: "Operations",
    description: "Operational defaults for freight workflows.",
    icon: FactoryIcon,
  },
  financial: {
    title: "Financial",
    description: "Financial defaults, currencies, and invoice settings.",
    icon: CalculatorIcon,
  },
  "quote-tool": {
    title: "Quote Tool",
    description:
      "Pricing tiers used when applying sell margins on quote charge lines.",
    icon: InvoiceIcon,
  },
  carriers: {
    title: "Carriers",
    description: "Manage carrier portal credentials and connections.",
    icon: KeyIcon,
  },
  "starboard-network": {
    title: "Starboard Network",
    description: "Network participation and partner visibility.",
    icon: NetworkIcon,
  },
  billing: {
    title: "Billing",
    description: "Plans, payment methods, and invoices.",
    icon: CurrencyDollarIcon,
  },
  usage: {
    title: "Usage",
    description: "Seat usage, quotas, and consumption over time.",
    icon: ChartLineUpIcon,
  },
  team: {
    title: "Team",
    description: "Members, roles, and access controls.",
    icon: UsersIcon,
  },
  "email-agent": {
    title: "Email Agent",
    description: "Automations and mailboxes for the email agent.",
    icon: EnvelopeSimpleIcon,
  },
  "developer-settings": {
    title: "Developer settings",
    description: "API keys, webhooks, and developer tooling.",
    icon: CodeIcon,
  },
  front: {
    title: "Front",
    description: "Front integration and shared inbox settings.",
    icon: BrowserIcon,
  },
  "change-log": {
    title: "Change Log",
    description: "Product updates and release notes.",
    icon: NewspaperIcon,
  },
}

export function isSettingsSection(value: string): value is SettingsSectionId {
  return value in settingsSectionMeta
}

export function getSectionMeta(section: string): SettingsSectionMeta {
  if (isSettingsSection(section)) {
    return settingsSectionMeta[section]
  }
  return {
    title: section,
    description: "Settings section.",
    icon: RobotIcon,
  }
}

export function sectionFromPath(pathname: string) {
  const parts = pathname.split("/").filter(Boolean)
  const last = parts[parts.length - 1] ?? ""
  if (isSettingsSection(last)) return last
  return ""
}

export function settingsSectionUrl(section: SettingsSectionId) {
  return `/${section}`
}
