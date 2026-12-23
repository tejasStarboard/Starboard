import { FREIGHT_CAPABILITY_SERVICES } from "@workspace/crm"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Separator } from "@workspace/ui/components/separator"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { useEffect, useState } from "react"

import { CompanyRoleFields } from "@/components/editor/company-role-fields"
import { LocationCombobox } from "@/components/shared/location-combobox"
import { OptionCombobox } from "@/components/shared/option-combobox"
import { useRecordOptions } from "@/hooks/use-record-options"
import { useVendorOptions } from "@/hooks/use-vendor-options"
import {
  ACTIVITY_KIND_OPTIONS,
  type CrmBrowseConfig,
} from "@/lib/object-config"

export function RecordCreateDialog({
  config,
  open,
  pending,
  onOpenChange,
  onCreate,
}: {
  config: CrmBrowseConfig
  open: boolean
  pending: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (input: Record<string, unknown>) => void
}) {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [roles, setRoles] = useState<string[]>(["customer"])
  const [kind, setKind] = useState("note")
  const [parentKind, setParentKind] = useState("account")
  const [parentId, setParentId] = useState("")
  const [origin, setOrigin] = useState("")
  const [destination, setDestination] = useState("")
  const [vendorId, setVendorId] = useState("")
  const [service, setService] = useState("carriage")
  const parents = useRecordOptions(
    parentKind,
    open && config.kind === "activity"
  )
  const vendors = useVendorOptions({
    enabled: open && config.kind === "rate_request",
    service: service as "carriage" | "origin" | "destination",
    origin,
    destination,
  })

  useEffect(() => {
    if (!open) {
      setName("")
      setEmail("")
      setRoles(["customer"])
      setKind("note")
      setParentKind("account")
      setParentId("")
      setOrigin("")
      setDestination("")
      setVendorId("")
      setService("carriage")
    }
  }, [open])

  function submit() {
    const title = name.trim()
    if (!title) return
    if (config.kind === "account") {
      onCreate({ name: title, details: { roles, capabilities: [] } })
      return
    }
    if (config.kind === "contact" || config.kind === "lead") {
      onCreate({ name: title, email: email.trim() || null })
      return
    }
    if (config.kind === "activity") {
      if (!parentId.trim()) return
      onCreate({
        subject: title,
        kind,
        parentKind,
        parentId: parentId.trim(),
      })
      return
    }
    if (config.kind === "case") {
      onCreate({ subject: title })
      return
    }
    if (config.kind === "rate_request") {
      onCreate({
        name: title,
        accountId: vendorId || null,
        details: {
          origin: origin.trim() || null,
          destination: destination.trim() || null,
          service,
        },
      })
      return
    }
    onCreate({ name: title })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[min(90vh,40rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-md">
        <DialogHeader className="shrink-0 p-4">
          <DialogTitle className="font-mono">{config.createLabel}</DialogTitle>
          <DialogDescription>
            Add a {config.title.toLowerCase()} to this workspace.
          </DialogDescription>
        </DialogHeader>
        <Separator />
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="crm-create-name">
              {config.titleField === "subject" ? "Subject" : "Name"}
            </Label>
            <Input
              id="crm-create-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          {config.kind === "account" ? (
            <CompanyRoleFields roles={roles} onRoles={setRoles} />
          ) : null}
          {config.kind === "contact" || config.kind === "lead" ? (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="crm-create-email">Email</Label>
              <Input
                id="crm-create-email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
          ) : null}
          {config.kind === "activity" ? (
            <>
              <div className="flex flex-col gap-1.5">
                <Label>Kind</Label>
                <Select
                  value={kind}
                  onValueChange={(value) => value && setKind(value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ACTIVITY_KIND_OPTIONS.map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Parent</Label>
                <Select
                  value={parentKind}
                  onValueChange={(value) => {
                    if (!value) return
                    setParentKind(value)
                    setParentId("")
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[
                      "account",
                      "contact",
                      "lead",
                      "opportunity",
                      "case",
                      "campaign",
                      "rate_request",
                    ].map((item) => (
                      <SelectItem key={item} value={item}>
                        {item.replace("_", " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Parent</Label>
                <OptionCombobox
                  value={parentId}
                  options={parents.data ?? []}
                  onValueChange={setParentId}
                  placeholder="Search parent"
                  emptyLabel="No matching record."
                  aria-label="Parent"
                />
              </div>
            </>
          ) : null}
          {config.kind === "rate_request" ? (
            <>
              <div className="flex flex-col gap-1.5">
                <Label>Service</Label>
                <OptionCombobox
                  value={service}
                  options={FREIGHT_CAPABILITY_SERVICES.map((item) => ({
                    value: item,
                    label: item,
                  }))}
                  onValueChange={(next) => {
                    setService(next || "carriage")
                    setVendorId("")
                  }}
                  placeholder="Service"
                  emptyLabel="No matching service."
                  aria-label="Service"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="crm-create-origin">Origin</Label>
                <LocationCombobox
                  value={origin}
                  onValueChange={setOrigin}
                  aria-label="Origin"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="crm-create-destination">Destination</Label>
                <LocationCombobox
                  value={destination}
                  onValueChange={setDestination}
                  aria-label="Destination"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Vendor</Label>
                <OptionCombobox
                  value={vendorId}
                  options={vendors.options}
                  onValueChange={setVendorId}
                  placeholder="Search vendor"
                  emptyLabel="No matching vendor."
                  aria-label="Vendor"
                />
              </div>
            </>
          ) : null}
        </div>
        <Separator />
        <DialogFooter className="shrink-0 p-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={
              pending ||
              !name.trim() ||
              (config.kind === "activity" && !parentId.trim())
            }
            onClick={submit}
          >
            Create
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
