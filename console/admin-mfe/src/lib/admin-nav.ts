import {
  BuildingsIcon,
  CurrencyDollarIcon,
  HeartbeatIcon,
  KeyIcon,
  MegaphoneIcon,
  ScrollIcon,
  ShieldCheckIcon,
  VaultIcon,
  WebhooksLogoIcon,
  type Icon,
} from "@phosphor-icons/react"

export type AdminNavItem = {
  title: string
  url: string
  icon: Icon
}

export const adminNav: AdminNavItem[] = [
  { title: "Orgs", url: "/orgs", icon: BuildingsIcon },
  { title: "Superadmins", url: "/superadmins", icon: ShieldCheckIcon },
  { title: "API keys", url: "/api-keys", icon: KeyIcon },
  { title: "Webhooks", url: "/webhooks", icon: WebhooksLogoIcon },
  { title: "Billing", url: "/billing", icon: CurrencyDollarIcon },
  { title: "Audit", url: "/audit", icon: ScrollIcon },
  { title: "Health", url: "/health", icon: HeartbeatIcon },
  { title: "Vault", url: "/vault", icon: VaultIcon },
  { title: "Messaging", url: "/messaging", icon: MegaphoneIcon },
]
