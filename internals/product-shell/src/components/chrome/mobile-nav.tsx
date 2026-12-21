import { ListIcon } from "@phosphor-icons/react"
import { useNavigate, useRouterState } from "@tanstack/react-router"
import { useAuth } from "@workspace/auth/react"
import { useActivityBarItems } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { cn } from "@workspace/ui/lib/utils"
import { useState } from "react"

import {
  MOBILE_CHROME_ACTIONS_ID,
  MOBILE_CHROME_BACK_ID,
  MOBILE_CHROME_TITLE_ID,
} from "@workspace/ui/components/mobile-chrome"

import { shellHref } from "@/lib/shell-nav"

const PRODUCT_ICON =
  (import.meta.env.VITE_PRODUCT_ICON as string | undefined)?.trim() ||
  "/product-icon.png"

export function MobileNav() {
  const [open, setOpen] = useState(false)
  const items = useActivityBarItems()
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const { session, isPending, signOut } = useAuth()

  const current =
    items.find(
      (item) => pathname === item.to || pathname.startsWith(`${item.to}/`)
    )?.title ?? "Menu"

  const userLabel =
    session?.user.name?.trim() || session?.user.email.split("@")[0] || "Account"

  function go(to: string) {
    setOpen(false)
    void navigate({ to: shellHref(to) })
  }

  return (
    <header className="flex h-12 shrink-0 items-center gap-1 border-b bg-background px-2 md:hidden">
      <Button
        type="button"
        variant="ghost"
        className="h-11 min-w-11 px-3"
        aria-label="Open navigation"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <ListIcon className="size-5" />
      </Button>
      <div
        id={MOBILE_CHROME_BACK_ID}
        className="flex items-center empty:hidden"
      />
      <a
        href="/"
        className="flex min-w-16 flex-1 items-center gap-2 text-sm font-medium"
      >
        <img
          src={PRODUCT_ICON}
          alt=""
          width={20}
          height={20}
          className="size-5 shrink-0 dark:invert"
        />
        <span
          id={MOBILE_CHROME_TITLE_ID}
          className="min-w-0 truncate data-[mobile-chrome-ready=true]:[&>[data-mobile-chrome-fallback]]:hidden"
        >
          <span data-mobile-chrome-fallback="">{current}</span>
        </span>
      </a>
      <div
        id={MOBILE_CHROME_ACTIONS_ID}
        className="flex max-w-[46%] min-w-0 shrink items-center justify-end gap-1 overflow-x-auto empty:hidden"
      />
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-[min(20rem,88vw)] gap-0 p-0">
          <SheetHeader className="border-b">
            <SheetTitle>Navigate</SheetTitle>
            <SheetDescription>Open a Starboard workspace.</SheetDescription>
          </SheetHeader>
          <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-2">
            {items.map((item) => {
              const Icon = item.icon
              const active =
                pathname === item.to || pathname.startsWith(`${item.to}/`)
              return (
                <Button
                  key={item.id}
                  type="button"
                  variant={active ? "secondary" : "ghost"}
                  className={cn(
                    "h-11 justify-start gap-3 px-3 text-sm",
                    active && "font-medium"
                  )}
                  onClick={() => go(item.to)}
                >
                  <Icon className="size-5" weight="duotone" />
                  {item.title}
                </Button>
              )
            })}
          </nav>
          <div className="mt-auto border-t p-2">
            {!isPending && session?.user ? (
              <div className="flex flex-col gap-1">
                <p className="truncate px-3 py-2 text-xs text-muted-foreground">
                  {userLabel}
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  className="h-11 justify-start px-3"
                  onClick={() => {
                    setOpen(false)
                    void signOut().then(() => navigate({ to: "/login" }))
                  }}
                >
                  Log out
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                variant="ghost"
                className="h-11 w-full justify-start px-3"
                onClick={() => {
                  setOpen(false)
                  void navigate({ to: "/login" })
                }}
              >
                Sign in
              </Button>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </header>
  )
}
