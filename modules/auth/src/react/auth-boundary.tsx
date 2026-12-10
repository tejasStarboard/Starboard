import {
  CircleNotchIcon,
  ShieldSlashIcon,
  SignInIcon,
} from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { useContext, type ReactNode } from "react"

import { AuthContext, useAuth } from "./context"
import { HostAuthProvider } from "./host-auth-provider"

const SHELL_LOGIN = "http://localhost:5100/login"

function defaultLoginHref(): string {
  if (typeof window === "undefined") return "/login"
  // Standalone remotes use the shell login UI; cookies are shared on localhost.
  return window.location.port === "5100" ? "/login" : SHELL_LOGIN
}

export type AuthBoundaryProps = {
  children: ReactNode
  /** Override the default unsigned-in UI. */
  fallback?: ReactNode
  /** Shown while the host session is resolving. */
  pendingFallback?: ReactNode
  /** Login path (default `/login` in shell, shell URL when standalone). */
  loginHref?: string
}

function AuthGate({
  children,
  fallback,
  pendingFallback,
  loginHref = defaultLoginHref(),
}: AuthBoundaryProps) {
  const { session, isPending } = useAuth()

  if (isPending) {
    return (
      pendingFallback ?? (
        <Empty className="min-h-full flex-1 border border-border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CircleNotchIcon className="animate-spin" weight="bold" />
            </EmptyMedia>
            <EmptyTitle>Checking session</EmptyTitle>
            <EmptyDescription>
              Confirming your sign-in. This usually only takes a moment.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )
    )
  }

  if (!session) {
    return (
      fallback ?? (
        <Empty className="min-h-full flex-1 border border-border">
          <EmptyHeader>
            <EmptyMedia variant="default">
              <ShieldSlashIcon />
            </EmptyMedia>
            <EmptyTitle>Sign in required</EmptyTitle>
            <EmptyDescription>
              This area is protected. Sign in through the shell, then return
              here to continue.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button size="sm" render={<a href={loginHref} />}>
              <SignInIcon data-icon="inline-start" />
              Sign in
            </Button>
          </EmptyContent>
        </Empty>
      )
    )
  }

  return children
}

function FullHeight({ children }: { children: ReactNode }) {
  return <div className="flex h-full min-h-0 flex-1 flex-col">{children}</div>
}

/**
 * Route / layout boundary for protected trees.
 * Reuses the shell `AuthProvider` when federated; mounts `HostAuthProvider`
 * when the remote runs standalone.
 */
export function AuthBoundary(props: AuthBoundaryProps) {
  const existing = useContext(AuthContext)
  const gate = <AuthGate {...props} />
  return (
    <FullHeight>
      {existing ? gate : <HostAuthProvider>{gate}</HostAuthProvider>}
    </FullHeight>
  )
}
