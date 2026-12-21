import type { Icon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Separator } from "@workspace/ui/components/separator"
import type { ReactNode } from "react"

export function SettingsPage({
  title,
  description,
  icon: Icon,
  children,
}: {
  title: string
  description: string
  icon: Icon
  children?: ReactNode
}) {
  return (
    <div className="mx-auto flex min-h-full w-full max-w-screen-md flex-col gap-4 p-4 md:p-6">
      <div className="flex items-start gap-3">
        <div className="flex size-10 items-center justify-center bg-muted">
          <Icon className="size-5" weight="duotone" />
        </div>
        <div className="min-w-0">
          <h1 className="text-lg font-medium text-balance">{title}</h1>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      <Separator />
      <div className="flex flex-1 flex-col">
        {children ?? (
          <Empty className="h-full bg-muted/30">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Icon weight="duotone" />
              </EmptyMedia>
              <EmptyTitle>{title} is not ready yet</EmptyTitle>
              <EmptyDescription className="max-w-xs text-pretty">
                {description} This settings page is not connected yet. Continue
                from Quotes, or keep working in Profile and Company.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent className="flex-row flex-wrap justify-center gap-2">
              <Button
                size="sm"
                nativeButton={false}
                render={<a href="/quotes" />}
              >
                Open Quotes
              </Button>
              <Button
                size="sm"
                variant="outline"
                nativeButton={false}
                render={<a href="/settings/profile" />}
              >
                Open Profile
              </Button>
            </EmptyContent>
          </Empty>
        )}
      </div>
      <div className="h-20 shrink-0" aria-hidden />
    </div>
  )
}
