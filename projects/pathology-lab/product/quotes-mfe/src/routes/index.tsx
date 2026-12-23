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
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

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
          <p className="p-4 text-sm text-muted-foreground" role="status">
            Loading quotes…
          </p>
        ) : items.length === 0 ? (
          <Empty className="p-6">
            <EmptyHeader>
              <EmptyTitle>No quotes yet</EmptyTitle>
              <EmptyDescription>
                Create one to add a client, tests, and fees.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="px-4">Quote</TableHead>
                <TableHead className="px-4">Client</TableHead>
                <TableHead className="px-4">Status</TableHead>
                <TableHead className="px-4">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow
                  key={item.id}
                  className="cursor-pointer"
                  onClick={() =>
                    void navigate({
                      to: "/$quoteId",
                      params: { quoteId: item.id },
                    })
                  }
                >
                  <TableCell className="px-4 font-mono text-xs">
                    <div className="flex flex-col gap-0.5">
                      <span>{item.quoteNumber}</span>
                      <span className="text-muted-foreground">
                        {item.shortId}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="px-4">
                    {item.customerNameSnapshot || "Untitled client"}
                  </TableCell>
                  <TableCell className="px-4">
                    {formatQuoteStatusLabel(item.status)}
                  </TableCell>
                  <TableCell className="px-4 tabular-nums">
                    {formatMoney(
                      parseNumeric(item.totalSellAmount),
                      item.displayCurrency
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  )
}
