import {
  VENDOR_SUBTYPE_ROLES,
  companyIsVendor,
  type VendorSubtypeRole,
} from "@workspace/crm"
import { Button } from "@workspace/ui/components/button"
import { Label } from "@workspace/ui/components/label"

const SUBTYPE_LABELS: Record<VendorSubtypeRole, string> = {
  carrier: "Carrier",
  origin_agent: "Origin Agent",
  dest_agent: "Destination Agent",
}

export function CompanyRoleFields({
  roles,
  onRoles,
  compact = false,
}: {
  roles: string[]
  onRoles: (roles: string[]) => void
  compact?: boolean
}) {
  const vendor = companyIsVendor(roles)
  const subtypes = VENDOR_SUBTYPE_ROLES.filter((role) => roles.includes(role))

  return (
    <div className={compact ? "flex flex-col gap-2" : "flex flex-col gap-3"}>
      <div className="flex flex-col gap-1.5">
        <Label
          className={compact ? "text-xs text-muted-foreground" : undefined}
        >
          Company kind
        </Label>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant={vendor ? "outline" : "default"}
            onClick={() => onRoles(["customer"])}
          >
            Customer
          </Button>
          <Button
            type="button"
            size="sm"
            variant={vendor ? "default" : "outline"}
            onClick={() =>
              onRoles(subtypes.length > 0 ? [...subtypes] : ["carrier"])
            }
          >
            Vendor
          </Button>
        </div>
      </div>
      {vendor ? (
        <div className="flex flex-col gap-1.5">
          <Label
            className={compact ? "text-xs text-muted-foreground" : undefined}
          >
            Vendor roles
          </Label>
          <div className="flex flex-wrap gap-2">
            {VENDOR_SUBTYPE_ROLES.map((role) => {
              const selected = roles.includes(role)
              return (
                <Button
                  key={role}
                  type="button"
                  size="sm"
                  variant={selected ? "default" : "outline"}
                  onClick={() => {
                    const next = selected
                      ? subtypes.filter((item) => item !== role)
                      : [...subtypes, role]
                    onRoles(next.length > 0 ? next : ["carrier"])
                  }}
                >
                  {SUBTYPE_LABELS[role]}
                </Button>
              )
            })}
          </div>
        </div>
      ) : null}
    </div>
  )
}
