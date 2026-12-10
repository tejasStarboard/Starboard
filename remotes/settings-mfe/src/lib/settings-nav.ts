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

/** Sections follow the divider groups from the legacy settings tab bar. */
export const navMain: SettingsNavGroup[] = [
  {
    title: "Organization",
    icon: BuildingsIcon,
    items: [
      { title: "Profile", url: "/profile" },
      { title: "Company", url: "/company" },
      { title: "Operations", url: "/operations" },
      { title: "Financial", url: "/financial" },
      { title: "Carriers", url: "/carriers" },
      { title: "Front", url: "/front" },
    ],
  },
  {
    title: "Products",
    icon: InvoiceIcon,
    items: [
      { title: "Quote Tool", url: "/quote-tool" },
      { title: "Starboard Network", url: "/starboard-network" },
      { title: "Email Agent", url: "/email-agent" },
    ],
  },
  {
    title: "Workspace",
    icon: UsersIcon,
    items: [
      { title: "Billing", url: "/billing" },
      { title: "Usage", url: "/usage" },
      { title: "Team", url: "/team" },
      { title: "Developer settings", url: "/developer-settings" },
    ],
  },
]

export const navSecondary: SettingsSecondaryItem[] = [
  {
    title: "Change Log",
    url: "/change-log",
    icon: NewspaperIcon,
  },
]

const sectionMeta: Record<
  string,
  { title: string; description: string; icon: Icon }
> = {
  profile: {
    title: "Profile",
    description: "Your profile, preferences, and notification defaults.",
    icon: UserIcon,
  },
  company: {
    title: "Company",
    description: "Company profile, branding, and business details.",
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
    description: "Configure quoting behavior and rate preferences.",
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

export const settingsSections = Object.keys(sectionMeta)

export function getSectionMeta(section: string) {
  return (
    sectionMeta[section] ?? {
      title: section,
      description: "Settings section.",
      icon: RobotIcon,
    }
  )
}

export function sectionFromPath(pathname: string) {
  const parts = pathname.split("/").filter(Boolean)
  const last = parts[parts.length - 1] ?? ""
  if (settingsSections.includes(last)) return last
  return ""
}
