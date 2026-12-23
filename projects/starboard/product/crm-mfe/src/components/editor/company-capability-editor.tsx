import { XIcon } from "@phosphor-icons/react"
import {
  servicesForRoles,
  type FreightCapability,
  type FreightCapabilityScope,
} from "@workspace/crm"
import { LANE_MODE_OPTIONS } from "@workspace/quotes"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@workspace/ui/components/item"

import { LocationCombobox } from "@/components/shared/location-combobox"
import { OptionCombobox } from "@/components/shared/option-combobox"
import { COUNTRY_OPTIONS } from "@/lib/countries"

const SERVICE_LABELS = {
  carriage: "Carriage",
  origin: "Origin",
  destination: "Destination",
} as const

function countryLabel(value: string) {
  return COUNTRY_OPTIONS.find((item) => item.value === value)?.label ?? value
}

export function CompanyCapabilityEditor({
  roles,
  capabilities,
  onChange,
}: {
  roles: string[]
  capabilities: FreightCapability[]
  onChange: (capabilities: FreightCapability[]) => void
}) {
  const services = servicesForRoles(roles)
  if (services.length === 0) return null

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-sm">Capabilities</h2>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() =>
            onChange([
              ...capabilities,
              {
                service: services[0] ?? "carriage",
                mode: services[0] === "carriage" ? "fcl" : null,
                scopes: [],
              },
            ])
          }
        >
          Add capability
        </Button>
      </div>
      {capabilities.length === 0 ? (
        <Empty className="border p-4">
          <EmptyHeader>
            <EmptyTitle>No lane limits yet</EmptyTitle>
            <EmptyDescription>
              This vendor stays eligible for every matching service.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : null}
      {capabilities.map((capability, index) => (
        <CapabilityRow
          key={`${capability.service}-${index}`}
          capability={capability}
          services={services}
          onChange={(next) =>
            onChange(
              capabilities.map((item, itemIndex) =>
                itemIndex === index ? next : item
              )
            )
          }
          onRemove={() =>
            onChange(capabilities.filter((_, itemIndex) => itemIndex !== index))
          }
        />
      ))}
    </section>
  )
}

function CapabilityRow({
  capability,
  services,
  onChange,
  onRemove,
}: {
  capability: FreightCapability
  services: Array<FreightCapability["service"]>
  onChange: (capability: FreightCapability) => void
  onRemove: () => void
}) {
  return (
    <div className="flex flex-col gap-3 border p-3">
      <div className="flex items-start gap-2">
        <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
          <OptionCombobox
            value={capability.service}
            options={services.map((service) => ({
              value: service,
              label: SERVICE_LABELS[service],
            }))}
            onValueChange={(service) =>
              onChange({
                ...capability,
                service: service as FreightCapability["service"],
                mode:
                  service === "carriage" ? (capability.mode ?? "fcl") : null,
              })
            }
            placeholder="Service"
            emptyLabel="No matching service."
            aria-label="Capability service"
          />
          {capability.service === "carriage" ? (
            <OptionCombobox
              value={capability.mode ?? ""}
              options={LANE_MODE_OPTIONS.map((item) => ({
                value: item.value,
                label: item.label,
              }))}
              onValueChange={(mode) =>
                onChange({ ...capability, mode: mode || null })
              }
              placeholder="Any mode"
              emptyLabel="No matching mode."
              aria-label="Capability mode"
            />
          ) : null}
        </div>
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          aria-label="Remove capability"
          onClick={onRemove}
        >
          <XIcon className="size-4" />
        </Button>
      </div>
      <ScopeList
        scopes={capability.scopes}
        onChange={(scopes) => onChange({ ...capability, scopes })}
      />
    </div>
  )
}

function ScopeList({
  scopes,
  onChange,
}: {
  scopes: FreightCapabilityScope[]
  onChange: (scopes: FreightCapabilityScope[]) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      {scopes.length === 0 ? (
        <Empty className="border p-4">
          <EmptyHeader>
            <EmptyTitle>No country or location limits</EmptyTitle>
            <EmptyDescription>
              This capability matches every lane.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ItemGroup className="gap-1">
          {scopes.map((scope, index) => (
            <Item key={`${scope.kind}-${scope.value}-${index}`} size="xs">
              <ItemDescription className="w-16 shrink-0">
                {scope.kind === "country" ? "Country" : "Location"}
              </ItemDescription>
              <ItemContent>
                <ItemTitle
                  className={
                    scope.kind === "location" ? "font-mono text-sm" : "text-sm"
                  }
                >
                  {scope.kind === "country"
                    ? countryLabel(scope.value)
                    : scope.value}
                </ItemTitle>
              </ItemContent>
              <ItemActions>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  aria-label={`Remove ${scope.value}`}
                  onClick={() =>
                    onChange(
                      scopes.filter((_, itemIndex) => itemIndex !== index)
                    )
                  }
                >
                  <XIcon className="size-4" />
                </Button>
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        <CountryScopeAdd
          onAdd={(value) => onChange([...scopes, { kind: "country", value }])}
        />
        <LocationScopeAdd
          onAdd={(value) => onChange([...scopes, { kind: "location", value }])}
        />
      </div>
    </div>
  )
}

function CountryScopeAdd({ onAdd }: { onAdd: (value: string) => void }) {
  return (
    <OptionCombobox
      value=""
      options={[...COUNTRY_OPTIONS]}
      onValueChange={(value) => {
        if (value.trim()) onAdd(value.trim().toUpperCase())
      }}
      placeholder="Add country"
      emptyLabel="No matching country."
      allowCustom
      aria-label="Add country scope"
    />
  )
}

function LocationScopeAdd({ onAdd }: { onAdd: (value: string) => void }) {
  return (
    <LocationCombobox
      value=""
      store="code"
      onValueChange={(value) => {
        if (value.trim()) onAdd(value.trim().toUpperCase())
      }}
      placeholder="Add UN/LOCODE"
      aria-label="Add location scope"
    />
  )
}
