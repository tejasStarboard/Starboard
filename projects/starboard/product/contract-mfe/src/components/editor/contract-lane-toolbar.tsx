import { ArrowsDownUpIcon, EyeIcon, PlusIcon } from "@phosphor-icons/react"
import {
  CONTRACT_LANE_SORTS,
  type ContractLaneSort,
  type ContractLaneSortDir,
} from "@workspace/contract"
import { Button } from "@workspace/ui/components/button"
import { ButtonGroup } from "@workspace/ui/components/button-group"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"

export const LANE_TABLE_COLUMNS = [
  { id: "route", label: "Route" },
  { id: "equipmentType", label: "Equipment" },
  { id: "buyAmount", label: "Buy" },
  { id: "calcMethod", label: "Calc" },
  { id: "transit", label: "Transit" },
  { id: "charges", label: "Charges" },
] as const

export type LaneTableColumnId = (typeof LANE_TABLE_COLUMNS)[number]["id"]

const SORT_LABELS: Record<ContractLaneSort, string> = {
  origin: "Origin",
  destination: "Destination",
  buy: "Buy price",
  transit: "Transit time",
}

export function ContractLaneToolbar({
  columnVisibility,
  sort,
  dir,
  onAddLane,
  onColumnVisibility,
  onSort,
  onDir,
}: {
  columnVisibility: Record<string, boolean>
  sort: ContractLaneSort | null
  dir: ContractLaneSortDir
  onAddLane: () => void
  onColumnVisibility: (columnId: LaneTableColumnId, visible: boolean) => void
  onSort: (sort: ContractLaneSort) => void
  onDir: (dir: ContractLaneSortDir) => void
}) {
  return (
    <ButtonGroup aria-label="Lane table actions">
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              size="icon-sm"
              variant="outline"
              aria-label="Choose visible columns"
            />
          }
        >
          <EyeIcon className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Columns</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {LANE_TABLE_COLUMNS.map((column) => (
              <DropdownMenuCheckboxItem
                key={column.id}
                checked={columnVisibility[column.id] !== false}
                closeOnClick={false}
                onCheckedChange={(checked) =>
                  onColumnVisibility(column.id, Boolean(checked))
                }
              >
                {column.label}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              size="icon-sm"
              variant="outline"
              aria-label="Sort lanes"
            />
          }
        >
          <ArrowsDownUpIcon className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Sort by</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuRadioGroup
              value={sort ?? ""}
              onValueChange={(value) => {
                if (
                  value === "origin" ||
                  value === "destination" ||
                  value === "buy" ||
                  value === "transit"
                ) {
                  onSort(value)
                }
              }}
            >
              {CONTRACT_LANE_SORTS.map((item) => (
                <DropdownMenuRadioItem key={item} value={item}>
                  {SORT_LABELS[item]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuRadioGroup
              value={dir}
              onValueChange={(value) => {
                if (value === "asc" || value === "desc") onDir(value)
              }}
            >
              <DropdownMenuRadioItem value="asc">
                Ascending
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="desc">
                Descending
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <Button size="sm" variant="outline" onClick={onAddLane}>
        <PlusIcon className="size-4" />
        Add lane
      </Button>
    </ButtonGroup>
  )
}
