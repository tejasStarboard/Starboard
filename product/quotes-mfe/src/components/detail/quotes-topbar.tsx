import { Link } from "@tanstack/react-router"
import { ReceiptIcon } from "@phosphor-icons/react"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@workspace/ui/components/breadcrumb"
import { Separator } from "@workspace/ui/components/separator"
import { cn } from "@workspace/ui/lib/utils"

type QuotesTopBarProps = {
  /** Current (leaf) crumb — omit on the quotes list. */
  current?: {
    label: string
    className?: string
  }
  trailing?: React.ReactNode
}

export function QuotesTopBar({ current, trailing }: QuotesTopBarProps) {
  return (
    <header className="flex h-11 shrink-0 items-center gap-3 border-b bg-background px-4">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <span
          className="flex size-6 shrink-0 items-center justify-center rounded-none bg-muted text-muted-foreground"
          aria-hidden
        >
          <ReceiptIcon className="size-3.5" />
        </span>
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              {current ? (
                <BreadcrumbLink
                  render={<Link to="/" />}
                  className="font-medium"
                >
                  Quotes
                </BreadcrumbLink>
              ) : (
                <BreadcrumbPage className="text-lg font-medium">
                  Quotes
                </BreadcrumbPage>
              )}
            </BreadcrumbItem>
            {current ? (
              <>
                <BreadcrumbSeparator />
                <BreadcrumbItem className="min-w-0">
                  <BreadcrumbPage
                    className={cn(
                      "truncate font-medium",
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
          <div className="flex shrink-0 items-center gap-2">{trailing}</div>
        </>
      ) : null}
    </header>
  )
}
