import { PlusIcon } from "@phosphor-icons/react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import {
  formatMoney,
  formatQuoteStatusLabel,
  parseNumeric,
} from "@pathology-lab/quotes"
import { toast, useQueryErrorToast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"

import { createQuote, listQuotes } from "@/lib/quotes-api"

export const Route = createFileRoute("/")({
  component: QuoteListPage,
})

function QuoteListPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const quotesQuery = useQuery({
    queryKey: ["pathology-quotes"],
    queryFn: listQuotes,
  })
  useQueryErrorToast(quotesQuery.error)

  const createMutation = useMutation({
    mutationFn: createQuote,
    onSuccess: async (detail) => {
      await queryClient.invalidateQueries({ queryKey: ["pathology-quotes"] })
      await navigate({
        to: "/$quoteId",
        params: { quoteId: detail.quote.id },
      })
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Could not create quote"
      )
    },
  })

  const items = quotesQuery.data?.items ?? []

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center justify-between border-b px-4 py-3">
        <div>
          <h1 className="text-sm font-medium">Quotes</h1>
          <p className="text-xs text-muted-foreground">
            Client fee proposals from tests, panels, and surcharges.
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => createMutation.mutate()}
          disabled={createMutation.isPending}
        >
          <PlusIcon data-icon="inline-start" />
          New quote
        </Button>
      </header>
      <div className="min-h-0 flex-1 overflow-auto">
        {quotesQuery.isLoading ? (
          <p className="p-4 text-sm text-muted-foreground">Loading quotes…</p>
        ) : items.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">
            No quotes yet. Create one to add a client, tests, and fees.
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">Quote</th>
                <th className="px-4 py-2 font-medium">Client</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr
                  key={item.id}
                  className="cursor-pointer border-b hover:bg-muted/40"
                  onClick={() =>
                    void navigate({
                      to: "/$quoteId",
                      params: { quoteId: item.id },
                    })
                  }
                >
                  <td className="px-4 py-2 font-mono text-xs">
                    {item.quoteNumber}
                    <span className="ml-2 text-muted-foreground">
                      {item.shortId}
                    </span>
                  </td>
                  <td className="px-4 py-2">
                    {item.customerNameSnapshot || "Untitled client"}
                  </td>
                  <td className="px-4 py-2">
                    {formatQuoteStatusLabel(item.status)}
                  </td>
                  <td className="px-4 py-2 tabular-nums">
                    {formatMoney(
                      parseNumeric(item.totalSellAmount),
                      item.displayCurrency
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
