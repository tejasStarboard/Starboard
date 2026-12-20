import {
  BoatIcon,
  ChartLineUpIcon,
  CreditCardIcon,
  CubeIcon,
  FileTextIcon,
  GearSixIcon,
  IdentificationBadgeIcon,
  InvoiceIcon,
  ReceiptIcon,
  ShareNetworkIcon,
  SquaresFourIcon,
} from "@phosphor-icons/react"
import type { ActivityBarItem } from "@workspace/shell-kit"

/**
 * Host-owned activity bar entries so every remote stays visible even when its
 * contribution module cannot load.
 */
export const fallbackActivityBar: ActivityBarItem[] = [
  {
    id: "crm-mfe",
    title: "CRM",
    icon: IdentificationBadgeIcon,
    to: "/crm",
    order: 10,
  },
  {
    id: "quotes-mfe",
    title: "Quotes",
    icon: ReceiptIcon,
    to: "/quotes",
    order: 20,
  },
  {
    id: "bookings-mfe",
    title: "Bookings",
    icon: BoatIcon,
    to: "/bookings",
    order: 22,
  },
  {
    id: "templates-mfe",
    title: "Templates",
    icon: FileTextIcon,
    to: "/templates",
    order: 25,
  },
  {
    id: "rate-management-mfe",
    title: "Rate Management",
    icon: InvoiceIcon,
    to: "/rate-management",
    order: 30,
  },
  {
    id: "os-mfe",
    title: "OS",
    icon: SquaresFourIcon,
    to: "/os",
    order: 40,
  },
  {
    id: "network-mfe",
    title: "Network",
    icon: ShareNetworkIcon,
    to: "/network",
    order: 50,
  },
  {
    id: "analytics-mfe",
    title: "Analytics",
    icon: ChartLineUpIcon,
    to: "/analytics",
    order: 60,
  },
  {
    id: "billing-mfe",
    title: "Billing",
    icon: CreditCardIcon,
    to: "/billing",
    order: 70,
  },
  {
    id: "settings-mfe",
    title: "Settings",
    icon: GearSixIcon,
    to: "/settings",
    order: 50,
    placement: "secondary",
  },
  // <turbo-gen:fallback-nav>
]

/** Default icon for remotes added by `pnpm gen:remote`. */
export const generatedRemoteIcon = CubeIcon
