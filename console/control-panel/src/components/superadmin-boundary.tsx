import {
  CircleNotchIcon,
  ShieldSlashIcon,
  SignInIcon,
} from "@phosphor-icons/react"
import { useAuth } from "@workspace/auth/react"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { useState, type ReactNode } from "react"

const PRODUCT_ORIGIN = "http://localhost:5100"

function productLoginHref(returnTo: string): string {
  const url = new URL("/login", PRODUCT_ORIGIN)
  url.searchParams.set("next", returnTo)
  return url.toString()
}

export function SuperAdminBoundary({ children }: { children: ReactNode }) {
  const { session, isPending, signOut, refresh } = useAuth()
  const [signingIn, setSigningIn] = useState(false)
  const [stopping, setStopping] = useState(false)

  const signInAsSuperAdmin = async () => {
    setSigningIn(true)
    try {
      await signOut()
    } catch {
      // Still send them to product login.
    }
    window.location.assign(productLoginHref(window.location.href))
  }

  const stopImpersonation = async () => {
    setStopping(true)
    try {
      await fetch("/api/v1/admin/impersonate/stop", {
        method: "POST",
        credentials: "include",
      })
      await refresh()
    } finally {
      setStopping(false)
    }
  }

  if (isPending) {
    return (
      <Empty className="min-h-svh flex-1 border-0">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CircleNotchIcon className="animate-spin" weight="bold" />
          </EmptyMedia>
          <EmptyTitle>Checking session</EmptyTitle>
          <EmptyDescription>
            Confirming elevated access for the control panel.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  if (!session) {
    return (
      <Empty className="min-h-svh flex-1 border-0">
        <EmptyHeader>
          <EmptyMedia variant="default">
            <ShieldSlashIcon />
          </EmptyMedia>
          <EmptyTitle>Sign in required</EmptyTitle>
          <EmptyDescription>
            Sign in through the product shell with a superadmin session, then
            return to the console.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button
            size="sm"
            disabled={signingIn}
            onClick={() => {
              void signInAsSuperAdmin()
            }}
          >
            <SignInIcon data-icon="inline-start" />
            {signingIn ? "Redirecting…" : "Sign in as super admin"}
          </Button>
        </EmptyContent>
      </Empty>
    )
  }

  if (session.impersonating) {
    return (
      <Empty className="min-h-svh flex-1 border-0">
        <EmptyHeader>
          <EmptyMedia variant="default">
            <ShieldSlashIcon />
          </EmptyMedia>
          <EmptyTitle>Impersonation active</EmptyTitle>
          <EmptyDescription>
            Stop impersonation to use the control panel.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent className="flex-row flex-wrap justify-center gap-2">
          <Button
            size="sm"
            disabled={stopping}
            onClick={() => {
              void stopImpersonation()
            }}
          >
            {stopping ? "Stopping…" : "Stop impersonation"}
          </Button>
          <Button
            size="sm"
            variant="outline"
            render={<a href={`${PRODUCT_ORIGIN}/`} />}
          >
            Back to product
          </Button>
        </EmptyContent>
      </Empty>
    )
  }

  if (!session.isSuperAdmin) {
    return (
      <Empty className="min-h-svh flex-1 border-0">
        <EmptyHeader>
          <EmptyMedia variant="default">
            <ShieldSlashIcon />
          </EmptyMedia>
          <EmptyTitle>Console access denied</EmptyTitle>
          <EmptyDescription>
            Only superadmins can use the console.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent className="flex-row flex-wrap justify-center gap-2">
          <Button
            size="sm"
            disabled={signingIn}
            onClick={() => {
              void signInAsSuperAdmin()
            }}
          >
            <SignInIcon data-icon="inline-start" />
            {signingIn ? "Redirecting…" : "Sign in as super admin"}
          </Button>
          <Button
            size="sm"
            variant="outline"
            render={<a href={`${PRODUCT_ORIGIN}/`} />}
          >
            Back to product
          </Button>
        </EmptyContent>
      </Empty>
    )
  }

  return children
}
