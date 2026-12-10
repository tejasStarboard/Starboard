import type { Icon } from "@phosphor-icons/react"
import {
  Empty,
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
    <div className="mx-auto flex min-h-full w-full max-w-screen-md flex-col gap-4 p-6">
      <div className="flex items-start gap-3">
        <div className="flex size-10 items-center justify-center bg-muted">
          <Icon className="size-5" weight="duotone" />
        </div>
        <div className="min-w-0">
          <h1 className="text-lg font-medium">{title}</h1>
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
              <EmptyTitle>{title}</EmptyTitle>
              <EmptyDescription className="max-w-xs text-pretty">
                Content for {title} goes here.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </div>
      <div className="h-20 shrink-0" aria-hidden />
    </div>
  )
}
