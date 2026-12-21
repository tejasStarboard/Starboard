import { CreditCardIcon, CurrencyDollarIcon } from "@phosphor-icons/react"
import { createFileRoute } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { RemoteTopBar } from "@workspace/ui/components/remote-top-bar"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"

export const Route = createFileRoute("/")({
  component: HomePage,
})

function HomePage() {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <RemoteTopBar icon={<CreditCardIcon />} rootLabel="Billing" />
      <div className="flex min-h-0 flex-1 items-center justify-center p-6">
        <Empty className="max-w-md border-0">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CurrencyDollarIcon weight="duotone" />
            </EmptyMedia>
            <EmptyTitle>Billing is not ready yet</EmptyTitle>
            <EmptyDescription>
              Plans, invoices, and payment methods are not available in this
              workspace yet. Continue quoting from Quotes, or manage the company
              from Settings.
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
              render={<a href="/settings" />}
            >
              Open Settings
            </Button>
          </EmptyContent>
        </Empty>
      </div>
    </div>
  )
}
