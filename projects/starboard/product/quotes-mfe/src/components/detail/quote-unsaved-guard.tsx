import { QuoteUnsavedLeaveDialog } from "@/components/detail/quote-unsaved-leave-dialog"
import { useQuoteUnsavedGuard } from "@/hooks/use-quote-unsaved-guard"

export function QuoteUnsavedGuard({ isDirty }: { isDirty: boolean }) {
  const blocker = useQuoteUnsavedGuard(isDirty)

  return (
    <QuoteUnsavedLeaveDialog
      open={blocker.status === "blocked"}
      onStay={() => blocker.reset?.()}
      onLeave={() => blocker.proceed?.()}
    />
  )
}
