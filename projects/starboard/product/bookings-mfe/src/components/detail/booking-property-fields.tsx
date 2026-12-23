import {
  BoatIcon,
  BuildingsIcon,
  CalendarBlankIcon,
  CurrencyDollarIcon,
  HashIcon,
  PackageIcon,
  PathIcon,
  ScalesIcon,
  TagIcon,
  UserIcon,
} from "@phosphor-icons/react"
import type {
  BookingDetailRow,
  BookingFormSnapshot,
  BookingStatus,
} from "@workspace/bookings"
import { Input } from "@workspace/ui/components/input"

import {
  PropertyItem,
  PropertyValue,
} from "@/components/detail/booking-sidebar-section"
import { BookingOwnerAvatar } from "@/components/shared/booking-owner-avatar"
import { BookingStatusIcon } from "@/components/shared/booking-status-icon"
import { BookingStatusSelect } from "@/components/shared/booking-status-select"
import { carrierLabel, formatValidity, modeLabel } from "@/lib/booking-display"

function RailInput({
  id,
  value,
  placeholder,
  disabled,
  onChange,
}: {
  id: string
  value: string
  placeholder: string
  disabled: boolean
  onChange: (value: string) => void
}) {
  return (
    <Input
      id={id}
      value={value}
      placeholder={placeholder}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}

export function BookingPropertyFields({
  booking,
  form,
  disabled,
  onStatusChange,
}: {
  booking: BookingDetailRow
  form: BookingFormSnapshot
  disabled: boolean
  onStatusChange: (status: BookingStatus) => Promise<void>
}) {
  const ownerLabel = booking.ownerName?.trim() || "Unassigned"

  return (
    <div className="flex flex-col gap-0.5">
      <PropertyItem icon={<BuildingsIcon />} label="Customer">
        <PropertyValue>
          {booking.customerNameSnapshot?.trim() || "No customer"}
        </PropertyValue>
      </PropertyItem>
      <PropertyItem icon={<CalendarBlankIcon />} label="Validity">
        <PropertyValue>
          {formatValidity(booking.validFrom, booking.validTo)}
        </PropertyValue>
      </PropertyItem>
      <PropertyItem
        icon={<BookingStatusIcon status={booking.status} />}
        label="Status"
      >
        <BookingStatusSelect
          status={booking.status}
          disabled={disabled}
          variant="field"
          onStatusChange={onStatusChange}
        />
      </PropertyItem>
      <PropertyItem icon={<UserIcon />} label="Assignee">
        <span className="flex min-w-0 items-center justify-end gap-1.5">
          {booking.ownerUserId || booking.ownerName ? (
            <BookingOwnerAvatar name={booking.ownerName} className="size-5" />
          ) : null}
          <PropertyValue>{ownerLabel}</PropertyValue>
        </span>
      </PropertyItem>
      <PropertyItem icon={<ScalesIcon />} label="Incoterm">
        <PropertyValue>{booking.incoterm?.trim() || "—"}</PropertyValue>
      </PropertyItem>
      <PropertyItem icon={<PathIcon />} label="Mode">
        <PropertyValue>{modeLabel(booking.mode)}</PropertyValue>
      </PropertyItem>
      <PropertyItem icon={<BoatIcon />} label="Carrier">
        <PropertyValue>
          {carrierLabel(booking.carrierSlug, form.extras)}
        </PropertyValue>
      </PropertyItem>
      <PropertyItem icon={<HashIcon />} label="Quote">
        <a
          href={`/quotes/${booking.quoteId}`}
          className="truncate text-right font-mono text-xs hover:underline"
        >
          {booking.quoteNumber || booking.quoteShortId || booking.quoteId}
        </a>
      </PropertyItem>
      <PropertyItem icon={<TagIcon />} label="Commodity">
        <PropertyValue>{booking.commodity?.trim() || "—"}</PropertyValue>
      </PropertyItem>
      <PropertyItem icon={<CurrencyDollarIcon />} label="Currency">
        <PropertyValue>{booking.displayCurrency?.trim() || "—"}</PropertyValue>
      </PropertyItem>
    </div>
  )
}

export function BookingIdentifierFields({
  booking,
  externalBookingId,
  externalQuoteId,
  disabled,
  onExternalBookingIdChange,
  onExternalQuoteIdChange,
}: {
  booking: BookingDetailRow
  externalBookingId: string
  externalQuoteId: string
  disabled: boolean
  onExternalBookingIdChange: (value: string) => void
  onExternalQuoteIdChange: (value: string) => void
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <PropertyItem icon={<HashIcon />} label="External booking ID">
        <RailInput
          id="detail-external-booking-id"
          value={externalBookingId}
          placeholder="Set booking ID"
          disabled={disabled}
          onChange={onExternalBookingIdChange}
        />
      </PropertyItem>
      <PropertyItem icon={<HashIcon />} label="External quote ID">
        <RailInput
          id="detail-external-quote-id"
          value={externalQuoteId}
          placeholder="Set quote ID"
          disabled={disabled}
          onChange={onExternalQuoteIdChange}
        />
      </PropertyItem>
      <PropertyItem icon={<HashIcon />} label="Quote ID">
        <PropertyValue mono>{booking.quoteShortId || "—"}</PropertyValue>
      </PropertyItem>
    </div>
  )
}

export function BookingLoadFields({
  booking,
  form,
}: {
  booking: BookingDetailRow
  form: BookingFormSnapshot
}) {
  const equipment =
    booking.cargoConfig.containers.length > 0
      ? booking.cargoConfig.containers
          .map((item) =>
            item.qty != null
              ? `${item.containerType} × ${item.qty}`
              : item.containerType
          )
          .join(", ")
      : form.containerTypes.length > 0
        ? form.containerTypes.join(", ")
        : "—"

  return (
    <div className="flex flex-col gap-0.5">
      <PropertyItem icon={<PackageIcon />} label="Qty">
        <PropertyValue>{form.qty ?? "—"}</PropertyValue>
      </PropertyItem>
      <PropertyItem icon={<PackageIcon />} label="Weight">
        <PropertyValue>{form.weight?.trim() || "—"}</PropertyValue>
      </PropertyItem>
      <PropertyItem icon={<PackageIcon />} label="Equipment">
        <PropertyValue>{equipment}</PropertyValue>
      </PropertyItem>
      <PropertyItem icon={<PackageIcon />} label="Cargo">
        <PropertyValue>
          {form.cargoDescription?.trim() || booking.commodity?.trim() || "—"}
        </PropertyValue>
      </PropertyItem>
    </div>
  )
}
