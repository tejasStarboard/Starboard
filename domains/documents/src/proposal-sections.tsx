import type { CSSProperties } from "react"

import type { DocumentBlock } from "./types"
import type {
  ProposalLetterhead,
  ProposalModel,
  ProposalPriceCard,
} from "./proposal"

const TABLE: CSSProperties = {
  width: "100%",
  borderCollapse: "collapse",
  fontSize: "11px",
}

const CELL: CSSProperties = {
  border: "1px solid #d5dbe3",
  padding: "6px 8px",
  textAlign: "left",
  verticalAlign: "top",
}

const HEAD: CSSProperties = {
  ...CELL,
  background: "#eef2f6",
  fontWeight: 700,
}

const BAR: CSSProperties = {
  background: "#3f4754",
  color: "#fff",
  borderRadius: 4,
  padding: "6px 10px",
  fontSize: "12px",
  fontWeight: 700,
}

function joinParts(parts: Array<string | null | undefined>, separator: string) {
  return parts
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join(separator)
}

function countryName(code: string) {
  const value = code.trim()
  if (!value) return ""
  if (value.length !== 2) return value
  try {
    return (
      new Intl.DisplayNames(["en"], { type: "region" }).of(
        value.toUpperCase()
      ) ?? value
    )
  } catch {
    return value
  }
}

function selected(
  block: DocumentBlock,
  fields: Array<{ key: string; label: string; value: string }>
) {
  if (!block.fieldKeys) return fields
  return fields.filter((field) => block.fieldKeys?.includes(field.key))
}

function FieldTable({
  columns,
}: {
  columns: Array<{ label: string; value: string }>
}) {
  if (columns.length === 0) return null
  return (
    <table style={TABLE}>
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column.label} style={HEAD}>
              {column.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr>
          {columns.map((column) => (
            <td key={column.label} style={CELL}>
              {column.value}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  )
}

export function ProposalLetterhead({
  company,
}: {
  company: ProposalLetterhead
}) {
  const name = company.name.trim() || "Company"
  const cityLine = joinParts(
    [
      joinParts([company.city, company.state], ", "),
      company.zip,
      countryName(company.country.trim() || "US"),
    ],
    " "
  )
  const address = joinParts([company.addressLine1, company.addressLine2], ", ")

  return (
    <header
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        gap: 16,
        height: "100%",
        width: "100%",
        paddingBottom: 8,
        borderBottom: "1px solid #c5ced8",
        overflow: "hidden",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {company.logoUrl ? (
          <img
            src={company.logoUrl}
            alt=""
            style={{ height: 36, maxWidth: 160, objectFit: "contain" }}
          />
        ) : (
          <svg width="34" height="28" viewBox="0 0 34 28" aria-hidden>
            <path
              d="M3 18c6-11 14-14 22-10 2 1 4 3 6 6-5-2-9-1-13 2-3 2-5 5-6 8-4-1-7-3-9-6Z"
              fill="#1d9bf0"
            />
            <path
              d="M6 20c5-8 12-11 19-8"
              fill="none"
              stroke="#0b3b66"
              strokeWidth="1.6"
            />
          </svg>
        )}
        <p
          style={{
            margin: 0,
            fontSize: 16,
            fontWeight: 800,
            letterSpacing: "0.04em",
            whiteSpace: "nowrap",
          }}
        >
          {name.toUpperCase()}
        </p>
      </div>
      <div
        style={{
          textAlign: "right",
          fontSize: 11,
          lineHeight: 1.45,
          color: "#222",
        }}
      >
        {address ? <p style={{ margin: 0 }}>{address}</p> : null}
        {cityLine ? <p style={{ margin: 0 }}>{cityLine}</p> : null}
        {company.phone.trim() ? (
          <p style={{ margin: 0 }}>Phone: {company.phone.trim()}</p>
        ) : null}
      </div>
    </header>
  )
}

function PriceCard({ card }: { card: ProposalPriceCard }) {
  return (
    <section
      style={{
        border: "1px solid #d5dbe3",
        height: "100%",
        overflow: "hidden",
      }}
    >
      <div style={{ ...BAR, borderRadius: 0 }}>{card.title}</div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 120px",
          fontSize: 11,
        }}
      >
        <div style={{ padding: "8px 10px 6px" }}>
          <p style={{ margin: 0, fontWeight: 600 }}>{card.freightName}</p>
          <p style={{ margin: "2px 0 0", color: "#4b5563" }}>{card.carrier}</p>
          <p style={{ margin: "4px 0 0", color: "#4b5563" }}>
            Transit Time: {card.transit}
          </p>
          <p style={{ margin: "2px 0 0", color: "#4b5563" }}>
            Route: {card.route}
          </p>
          <p style={{ margin: "4px 0 0", color: "#4b5563" }}>
            Expiry Date: {card.expiry}
          </p>
        </div>
        <div
          style={{
            padding: "8px 10px",
            textAlign: "right",
            borderLeft: "1px solid #e5e7eb",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {card.freightAmount}
        </div>
        {card.extras.map((line) => (
          <div key={line.name} style={{ display: "contents" }}>
            <div style={{ padding: "4px 10px 6px" }}>{line.name}</div>
            <div
              style={{
                padding: "4px 10px 6px",
                textAlign: "right",
                borderLeft: "1px solid #e5e7eb",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {line.amount}
            </div>
          </div>
        ))}
        <div
          style={{
            padding: "6px 10px",
            borderTop: "1px solid #d5dbe3",
            fontWeight: 700,
          }}
        >
          {card.subtotalLabel}
        </div>
        <div
          style={{
            padding: "6px 10px",
            borderTop: "1px solid #d5dbe3",
            borderLeft: "1px solid #e5e7eb",
            textAlign: "right",
            fontWeight: 700,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {card.subtotal}
        </div>
      </div>
    </section>
  )
}

export function ProposalRoleView({
  block,
  model,
  company,
}: {
  block: DocumentBlock
  model: ProposalModel
  company: ProposalLetterhead
}) {
  if (block.kind === "chrome") {
    if (block.chrome === "footer") {
      return (
        <div
          style={{
            display: "flex",
            height: "100%",
            alignItems: "flex-end",
            justifyContent: "space-between",
            fontSize: 10,
            color: "#4b5563",
          }}
        >
          <span>{company.website || company.phone}</span>
          <span>{company.name}</span>
        </div>
      )
    }
    return <ProposalLetterhead company={company} />
  }

  if (block.role === "title") {
    return (
      <h1 style={{ margin: 0, fontSize: 22 }}>
        {block.text?.trim() || "Proposal"}
      </h1>
    )
  }

  if (block.role === "quote-meta") {
    const fields = selected(block, [
      { key: "quoteNumber", label: "Quote Number", value: model.quoteNumber },
      { key: "preparedFor", label: "Prepared For", value: model.preparedFor },
      {
        key: "dateSubmitted",
        label: "Date Submitted",
        value: model.dateSubmitted,
      },
      { key: "validUntil", label: "Valid Until", value: model.validUntil },
      {
        key: "contactEmail",
        label: "Contact Email",
        value: model.contactEmail,
      },
    ])
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <FieldTable columns={fields.slice(0, 2)} />
        <FieldTable columns={fields.slice(2)} />
      </div>
    )
  }

  if (block.role === "route") {
    return <div style={BAR}>{block.text?.trim() || model.routeBanner}</div>
  }

  if (block.role === "quote-details") {
    const fields = selected(block, [
      { key: "mode", label: "Mode of Transport", value: model.mode },
      { key: "freightTerm", label: "Freight Term", value: model.freightTerm },
      {
        key: "serviceType",
        label: "Type of Service",
        value: model.serviceType,
      },
      { key: "commodity", label: "Commodity", value: model.commodity },
      {
        key: "description",
        label: "Description of Goods",
        value: model.description,
      },
    ])
    return (
      <div>
        <h2 style={{ margin: "0 0 8px", fontSize: 16 }}>Quote Details</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <FieldTable columns={fields.slice(0, 3)} />
          <FieldTable columns={fields.slice(3)} />
        </div>
      </div>
    )
  }

  if (block.role === "equipment") {
    return (
      <table style={TABLE}>
        <thead>
          <tr>
            <th style={HEAD}>Container/Cargo Type</th>
            <th style={HEAD}>Quantity</th>
          </tr>
        </thead>
        <tbody>
          {model.equipment.map((row) => (
            <tr key={`${row.type}-${row.quantity}`}>
              <td style={CELL}>{row.type}</td>
              <td style={CELL}>{row.quantity}</td>
            </tr>
          ))}
        </tbody>
      </table>
    )
  }

  if (block.role === "lane-meta") {
    return (
      <FieldTable
        columns={selected(block, [
          {
            key: "originCountry",
            label: "Origin Country",
            value: model.originCountry,
          },
          {
            key: "destinationCountry",
            label: "Destination Country",
            value: model.destinationCountry,
          },
          {
            key: "paymentTerms",
            label: "Payment Terms",
            value: model.paymentTerms,
          },
          { key: "insurance", label: "Insurance", value: model.insurance },
        ])}
      />
    )
  }

  if (block.role === "price-details") {
    return (
      <div>
        <h2 style={{ margin: "0 0 6px", fontSize: 16 }}>
          {block.text?.trim() || "Price Details"}
        </h2>
        <div style={{ borderTop: "1px solid #c5ced8" }} />
      </div>
    )
  }

  if (block.role === "price-card") {
    const index = Number(block.text ?? "0")
    const card = model.cards[index]
    if (!card) return null
    return <PriceCard card={card} />
  }

  if (block.role === "grand-total") {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          borderTop: "1px solid #c5ced8",
          paddingTop: 8,
          fontSize: 14,
          fontWeight: 700,
        }}
      >
        <span>Grand Total</span>
        <span style={{ fontVariantNumeric: "tabular-nums" }}>
          {model.grandTotal}
        </span>
      </div>
    )
  }

  if (block.role === "inclusions") {
    return (
      <div>
        <div style={BAR}>
          {block.text?.trim() || "Quote Inclusions/Exclusions"}
        </div>
        <p style={{ margin: "10px 0 0", fontSize: 13, fontWeight: 700 }}>
          Terms & Conditions:
        </p>
      </div>
    )
  }

  if (block.role === "terms") {
    return (
      <div>
        <ul
          style={{ margin: 0, paddingLeft: 18, fontSize: 12, lineHeight: 1.55 }}
        >
          {model.terms.map((term) => (
            <li key={term} style={{ marginBottom: 4 }}>
              {term}
            </li>
          ))}
        </ul>
        <p
          style={{
            marginTop: 24,
            textAlign: "center",
            fontSize: 12,
            color: "#4b5563",
          }}
        >
          Subject to Starboard Systems Standard Trading Conditions
        </p>
      </div>
    )
  }

  if (block.kind === "text") {
    return <p style={{ margin: 0, fontSize: 12 }}>{block.text || "Text"}</p>
  }

  return null
}
