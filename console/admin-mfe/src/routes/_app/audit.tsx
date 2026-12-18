import { createColumnHelper } from "@tanstack/react-table"
import { createFileRoute } from "@tanstack/react-router"
import { toast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@workspace/ui/components/combobox"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@workspace/ui/components/pagination"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { useCallback, useEffect, useMemo, useState } from "react"

import { DataTable, type DataTableFeatures } from "@/components/data-table"
import { adminFetch } from "@/lib/admin-api"

export const Route = createFileRoute("/_app/audit")({
  component: AuditPage,
})

type AuditEvent = {
  id: string
  actor?: string | null
  action: string
  resource?: string | null
  createdAt: string
}

type AuditFilters = {
  actions: string[]
  actors: string[]
}

type ActorOption = {
  value: string
  label: string
}

const ALL_ACTIONS = { value: "", label: "All actions" }

const columnHelper = createColumnHelper<DataTableFeatures, AuditEvent>()

function formatCreatedAt(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value || "—"
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date)
}

const columns = columnHelper.columns([
  columnHelper.accessor("action", {
    header: "Action",
    cell: ({ row }) => (
      <span className="font-medium">{row.original.action}</span>
    ),
  }),
  columnHelper.accessor("actor", {
    header: "Actor",
    cell: ({ row }) => (
      <span className="text-muted-foreground">{row.original.actor ?? "—"}</span>
    ),
  }),
  columnHelper.accessor("resource", {
    header: "Resource",
    cell: ({ row }) => (
      <span className="font-mono text-xs text-muted-foreground">
        {row.original.resource ?? "—"}
      </span>
    ),
  }),
  columnHelper.accessor("createdAt", {
    header: "When",
    cell: ({ row }) => (
      <span className="whitespace-nowrap text-muted-foreground">
        {formatCreatedAt(row.original.createdAt)}
      </span>
    ),
  }),
])

function AuditPage() {
  const [action, setAction] = useState("")
  const [actor, setActor] = useState("")
  const [actions, setActions] = useState<string[]>([])
  const [actors, setActors] = useState<string[]>([])
  const [items, setItems] = useState<AuditEvent[]>([])
  const [page, setPage] = useState(0)
  const [cursorStack, setCursorStack] = useState<(string | null)[]>([null])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const actionItems = useMemo(
    () => [ALL_ACTIONS, ...actions.map((value) => ({ value, label: value }))],
    [actions]
  )

  const actorOptions = useMemo<ActorOption[]>(
    () => actors.map((value) => ({ value, label: value })),
    [actors]
  )

  const selectedActor = useMemo(
    () => actorOptions.find((option) => option.value === actor) ?? null,
    [actorOptions, actor]
  )

  const selectedAction = useMemo(
    () => actionItems.find((item) => item.value === action) ?? ALL_ACTIONS,
    [actionItems, action]
  )

  const loadFilters = useCallback(async () => {
    try {
      const data = await adminFetch<AuditFilters>("/admin/audit/filters")
      setActions(data.actions ?? [])
      setActors(data.actors ?? [])
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load audit filters"
      )
    }
  }, [])

  const loadPage = useCallback(
    async (pageIndex: number, cursor: string | null) => {
      setLoading(true)
      try {
        const params = new URLSearchParams()
        if (action.trim()) params.set("action", action.trim())
        if (actor.trim()) params.set("actor", actor.trim())
        if (cursor) params.set("cursor", cursor)
        params.set("limit", "50")
        const data = await adminFetch<{
          items: AuditEvent[]
          nextCursor: string | null
        }>(`/admin/audit?${params}`)
        setItems(data.items ?? [])
        setNextCursor(data.nextCursor)
        setPage(pageIndex)
        setCursorStack((prev) => {
          const next = prev.slice(0, pageIndex)
          next[pageIndex] = cursor
          return next
        })
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to load audit")
      } finally {
        setLoading(false)
      }
    },
    [action, actor]
  )

  useEffect(() => {
    void loadFilters()
  }, [loadFilters])

  useEffect(() => {
    void loadPage(0, null)
  }, [loadPage])

  const canPrev = page > 0 && !loading
  const canNext = Boolean(nextCursor) && !loading

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Audit</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Recent audit events from platform admin.
        </p>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-[14rem] flex-col gap-1.5 text-sm">
          Action
          <Select
            items={actionItems}
            value={selectedAction}
            onValueChange={(next) => {
              setAction(typeof next === "string" ? next : (next?.value ?? ""))
            }}
            itemToStringLabel={(item) =>
              typeof item === "string" ? item : (item?.label ?? "")
            }
          >
            <SelectTrigger className="w-full min-w-[14rem]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start">
              {actionItems.map((item) => (
                <SelectItem key={item.value || "all"} value={item}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <label className="flex min-w-[16rem] flex-col gap-1.5 text-sm">
          Actor
          <Combobox
            items={actorOptions}
            value={selectedActor}
            onValueChange={(next) => {
              setActor(next?.value ?? "")
            }}
            itemToStringLabel={(item) => item?.label ?? ""}
            isItemEqualToValue={(a, b) => a.value === b.value}
          >
            <ComboboxInput
              placeholder="Search actors…"
              showClear
              className="w-full min-w-[16rem]"
            />
            <ComboboxContent>
              <ComboboxEmpty>No actors found.</ComboboxEmpty>
              <ComboboxList>
                {(option: ActorOption) => (
                  <ComboboxItem key={option.value} value={option}>
                    <span className="truncate">{option.label}</span>
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </label>
        <Button
          type="button"
          disabled={loading}
          onClick={() => void loadPage(0, null)}
        >
          Filter
        </Button>
      </div>
      <DataTable
        columns={columns}
        data={items}
        emptyMessage={loading ? "Loading…" : "No audit events match."}
      />
      {page > 0 || nextCursor ? (
        <Pagination className="justify-start">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                href="#"
                aria-disabled={!canPrev}
                tabIndex={canPrev ? 0 : -1}
                className={
                  !canPrev ? "pointer-events-none opacity-50" : undefined
                }
                onClick={(event) => {
                  event.preventDefault()
                  if (!canPrev) return
                  void loadPage(page - 1, cursorStack[page - 1] ?? null)
                }}
              />
            </PaginationItem>
            <PaginationItem>
              <span className="flex h-8 items-center px-2 text-sm text-muted-foreground">
                Page {page + 1}
              </span>
            </PaginationItem>
            <PaginationItem>
              <PaginationNext
                href="#"
                aria-disabled={!canNext}
                tabIndex={canNext ? 0 : -1}
                className={
                  !canNext ? "pointer-events-none opacity-50" : undefined
                }
                onClick={(event) => {
                  event.preventDefault()
                  if (!canNext || !nextCursor) return
                  void loadPage(page + 1, nextCursor)
                }}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      ) : null}
    </div>
  )
}
