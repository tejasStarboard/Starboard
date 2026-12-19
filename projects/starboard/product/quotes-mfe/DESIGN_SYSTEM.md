# Quotes MFE design system

Linear-inspired ticket UX for quotes. Domain labels and status capabilities stay in `@workspace/quotes`.

## Concept map

| Linear           | Quotes                                                              |
| ---------------- | ------------------------------------------------------------------- |
| Issue            | Quote                                                               |
| ID (`SB-5155`)   | `shortId` (`quoteNumber` stays internal)                            |
| Title            | Customer · origin → destination (RFQ `subject` when set)            |
| Status           | Quote status                                                        |
| Assignee         | Owner                                                               |
| Labels           | Mode, company type                                                  |
| Properties rail  | Status, owner, customer, validity, Incoterm, currency, tier, totals |
| Description body | Lanes → cargo/legs → charge table                                   |
| Activity         | Quote events + booking requests                                     |
| Views            | Pending / Final / All                                               |
| List / Board     | Grouped rows / status columns                                       |

## Browse

- Shared chrome: view tabs, filter chips, List | Board toggle, New quote, search.
- **List:** status-grouped rows — status icon menu · shortId · title · mode/company chips · owner avatar menu · date.
- **Board:** one column per status in the active view; cards use the same icon menus (status + owner) plus chips.
- Status / owner controls are Linear-style icon triggers opening searchable Command popovers (`Change status…` / `Assign to…`).
- Right-click context menu on list rows and board cards: Status / Assignee submenus, gated Send · Mark as · Revise · Create booking, Open / copy actions.
- Persist layout in `localStorage` key `quotes-mfe:browse-layout` (`list` \| `board`).

## Detail

- Left canvas: lanes + charge table; fills remaining height and scrolls.
- Rate options: tabs for multiple alternatives. **Add alternative** ButtonGroup next to tabs appends an empty option; chevron menu → **Add manual rate** (empty Manual tab). **Add Charge** under the table adds a line on the active option. Each option has route/transit + charge table (Description / Container / Units / Unit Cost / Qty / Total Sell / ⋮ menu: Include · Split if included · Delete; ORIGIN·DESTINATION·GLOBALS groups; Total Buy · Markup · Total Sell). UI-state for now (not yet a DB `rate_options` table).
- Right rail: VS Code-style collapsible sections (`Properties`, `Labels`, `Totals`, `Activity`) — each open section scrolls in its own space; Totals sizes to content. Icon + control rows, no per-field titles. Desktop uses resizable panels (drag handle); default ~28% width, min 260px.
- Main-column bottom bar (not shell status bar, not under the right rail): workflow actions fixed under the scrollable lanes/charges canvas; right rail stays full height, gated by `quoteStatusCapabilities`.

## Density

- Prefer chips, avatars, and icon Command menus over dense spreadsheet columns.
- Use `@workspace/ui` composition (`Badge`, `Avatar`, `Card`, `Tabs`, `Toggle`, `Popover`, `Command`, `ContextMenu`) — no new primitives in the remote.
