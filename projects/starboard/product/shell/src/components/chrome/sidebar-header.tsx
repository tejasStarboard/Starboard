import { SidebarHeader as SidebarHeaderSlot } from "@workspace/ui/components/sidebar"

const PRODUCT_ICON =
  (import.meta.env.VITE_PRODUCT_ICON as string | undefined)?.trim() ||
  "/product-icon.svg"

function productAppUrl() {
  const configured = (
    import.meta.env.VITE_SHELL_ORIGIN as string | undefined
  )
    ?.trim()
    .replace(/\/$/, "")
  if (configured) return configured
  if (typeof window !== "undefined") return window.location.origin
  return "/"
}

function productName() {
  if (typeof document === "undefined") return "Home"
  return document.title.trim() || "Home"
}

export function SidebarHeader() {
  const name = productName()
  const href = productAppUrl()

  return (
    <SidebarHeaderSlot className="h-12 shrink-0 items-center justify-center gap-0 border-b border-sidebar-border p-0">
      <a
        href={href}
        aria-label={`${name} home`}
        title={name}
        className="flex size-9 items-center justify-center text-sidebar-foreground ring-sidebar-ring outline-hidden hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2"
      >
        <img
          src={PRODUCT_ICON}
          alt=""
          width={20}
          height={20}
          className="size-5 dark:invert"
        />
      </a>
    </SidebarHeaderSlot>
  )
}
