import { Link } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"

export function ShellNotFound() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center p-8">
      <Empty className="max-w-md flex-none border border-dashed">
        <EmptyHeader>
          <EmptyTitle>Page not found</EmptyTitle>
          <EmptyDescription>
            This path is not part of the current product.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button size="sm" nativeButton={false} render={<Link to="/" />}>
            Back to home
          </Button>
        </EmptyContent>
      </Empty>
    </div>
  )
}
