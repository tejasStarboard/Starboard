import { ArrowLeftIcon } from "@phosphor-icons/react"
import type { ReactElement, ReactNode } from "react"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@workspace/ui/components/breadcrumb"
import { Button } from "@workspace/ui/components/button"
import {
  MobileChromePortal,
  useMobileChromeViewport,
} from "@workspace/ui/components/mobile-chrome"
import { Separator } from "@workspace/ui/components/separator"
import { cn } from "@workspace/ui/lib/utils"

export function RemoteTopBar({
  icon,
  rootLabel,
  rootLink,
  current,
  trailing,
  className,
}: {
  icon: ReactNode
  rootLabel: string
  rootLink?: ReactElement
  current?: {
    label: string
    className?: string
  }
  trailing?: ReactNode
  className?: string
}) {
  const title = current?.label ?? rootLabel
  const mobile = useMobileChromeViewport()

  if (mobile) {
    return (
      <MobileChromePortal
        back={
          current && rootLink ? (
            <Button
              variant="ghost"
              className="h-11 min-w-11 px-2"
              aria-label={`Back to ${rootLabel}`}
              nativeButton={false}
              render={rootLink}
            >
              <ArrowLeftIcon className="size-5" />
            </Button>
          ) : null
        }
        title={
          <span
            className={cn("truncate text-sm font-medium", current?.className)}
            title={title}
          >
            {title}
          </span>
        }
        actions={trailing}
      />
    )
  }

  return (
    <header
      className={cn(
        "flex h-12 shrink-0 items-center gap-3 border-b bg-background px-4",
        className
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <span
          className="flex size-6 shrink-0 items-center justify-center rounded-none bg-muted text-muted-foreground [&_svg]:size-3.5"
          aria-hidden
        >
          {icon}
        </span>
        <Breadcrumb>
          <BreadcrumbList className="text-sm">
            <BreadcrumbItem>
              {current && rootLink ? (
                <BreadcrumbLink
                  render={rootLink}
                  className="text-sm font-medium"
                >
                  {rootLabel}
                </BreadcrumbLink>
              ) : (
                <BreadcrumbPage className="text-sm font-medium">
                  {rootLabel}
                </BreadcrumbPage>
              )}
            </BreadcrumbItem>
            {current ? (
              <>
                <BreadcrumbSeparator />
                <BreadcrumbItem className="min-w-0">
                  <BreadcrumbPage
                    className={cn(
                      "truncate text-sm font-medium",
                      current.className
                    )}
                    title={current.label}
                  >
                    {current.label}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </>
            ) : null}
          </BreadcrumbList>
        </Breadcrumb>
      </div>
      {trailing ? (
        <>
          <Separator orientation="vertical" />
          <div className="flex min-w-0 items-center justify-end gap-2">
            {trailing}
          </div>
        </>
      ) : null}
    </header>
  )
}
