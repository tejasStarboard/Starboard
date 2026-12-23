# No separator characters in UI

Strictly prohibited. Never glue pieces of information into one line with a
separator character. It reads as cheap and unfinished.

## Banned

- Middle dot `·`, bullet `•`, pipe `|`, slash or dash used as a divider
- `.join(" · ")` and template strings like `` `${name} · ${date}` ``
- Swapping one divider for another, including commas or brackets chaining
  unrelated facts

This covers everything a person reads: screens, cards, hover cards, menus,
combobox options, toasts, PDFs, emails, and strings returned by services.

## Do instead

Give each fact its own place, chosen by how important it is.

- Name and value: name on the left, value right-aligned
- Primary and secondary: title, with a muted line under it
- Several facts: columns, a small label and value grid, or separate lines
- Short statuses: a badge
- Items in a row: separate elements spaced with `gap-*`

```tsx
// BAD
<ItemDescription>{name} · {date}</ItemDescription>

// GOOD
<ItemContent>
  <ItemTitle>{code}</ItemTitle>
  <ItemDescription>{name}</ItemDescription>
</ItemContent>
<ItemContent className="items-end">
  <ItemTitle className="tabular-nums">{rate}</ItemTitle>
  <ItemDescription>{date}</ItemDescription>
</ItemContent>
```

A route arrow (`Shanghai → Los Angeles`) shows direction and is allowed.

When editing a file that already has a banned divider, replace it.
