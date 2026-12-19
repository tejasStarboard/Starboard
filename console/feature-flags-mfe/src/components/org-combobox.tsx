import { useAdminOrgs } from "@workspace/auth/react"
import { useQueryErrorToast } from "@workspace/shell-kit"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@workspace/ui/components/combobox"
import { useMemo } from "react"

export type OrgOption = {
  value: string
  label: string
}

type OrgComboboxProps = {
  value: string
  onValueChange: (orgId: string) => void
  id?: string
  placeholder?: string
  className?: string
  allowEmpty?: boolean
  disabled?: boolean
}

export function OrgCombobox({
  value,
  onValueChange,
  id,
  placeholder = "Select organization…",
  className,
  allowEmpty = false,
  disabled = false,
}: OrgComboboxProps) {
  const query = useAdminOrgs()
  useQueryErrorToast(query.error)
  const orgs = useMemo(
    () =>
      (query.data ?? []).map((org) => ({
        value: org.id,
        label: org.name || org.slug || org.id,
      })),
    [query.data]
  )
  const loadFailed = query.isError

  const selected = useMemo(
    () => orgs.find((org) => org.value === value) ?? null,
    [orgs, value]
  )

  return (
    <div className={className}>
      <Combobox
        items={orgs}
        value={selected}
        onValueChange={(next) => {
          onValueChange(next?.value ?? "")
        }}
        itemToStringLabel={(item) => item?.label ?? ""}
        isItemEqualToValue={(a, b) => a.value === b.value}
        disabled={disabled}
      >
        <ComboboxInput
          id={id}
          placeholder={loadFailed ? "Could not load orgs" : placeholder}
          showClear={allowEmpty}
          disabled={disabled || loadFailed}
          className="w-full min-w-[16rem]"
        />
        <ComboboxContent>
          <ComboboxEmpty>No organizations found.</ComboboxEmpty>
          <ComboboxList>
            {(org: OrgOption) => (
              <ComboboxItem key={org.value} value={org}>
                <span className="truncate">{org.label}</span>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  )
}
