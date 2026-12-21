---
name: Starboard
description: Dense freight quote desk with square controls, neutral tokens, and mono labels.
colors:
  background: "oklch(1 0 0)"
  foreground: "oklch(0.145 0 0)"
  primary: "oklch(0.205 0 0)"
  primary-foreground: "oklch(0.985 0 0)"
  secondary: "oklch(0.97 0 0)"
  muted: "oklch(0.97 0 0)"
  muted-foreground: "oklch(0.556 0 0)"
  destructive: "oklch(0.577 0.245 27.325)"
  border: "oklch(0.922 0 0)"
  ring: "oklch(0.52 0 0)"
  sidebar-primary: "oklch(0.205 0 0)"
  dark-background: "oklch(0.145 0 0)"
  dark-foreground: "oklch(0.985 0 0)"
  dark-primary: "oklch(0.922 0 0)"
  dark-destructive: "oklch(0.704 0.191 22.216)"
  dark-ring: "oklch(0.62 0 0)"
  dark-sidebar-primary: "oklch(0.488 0.243 264.376)"
typography:
  body:
    fontFamily: "ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  title:
    fontFamily: "ui-sans-serif, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 500
    lineHeight: 1.3
  heading:
    fontFamily: "JetBrains Mono Variable, monospace"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.3
  label:
    fontFamily: "ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.3
  mono:
    fontFamily: "JetBrains Mono Variable, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.3
  caption:
    fontFamily: "JetBrains Mono Variable, monospace"
    fontSize: "10px"
    fontWeight: 400
    lineHeight: 1.3
rounded:
  none: "0px"
  token: "0.625rem"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.none}"
    padding: "0 10px"
    height: "32px"
    typography: "{typography.label}"
  button-primary-hover:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
  button-outline:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.none}"
    padding: "0 10px"
    height: "32px"
  input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.none}"
    padding: "4px 10px"
    height: "32px"
  card:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.none}"
    padding: "16px"
  badge:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.none}"
    padding: "2px 8px"
    height: "20px"
---

# Design System: Starboard

## Overview

**Creative North Star: "The Quote Desk"**

Starboard is an operator desk. The product shell keeps a 48px icon rail, a main work surface, and a 24px status bar so quoting stays in view. Console chrome follows the same compact layout. Page titles are usually system sans; dialog, card, sheet, and empty titles use JetBrains Mono. Quote IDs, vault paths, and the status bar also use mono.

Confirmed color language uses Background, Foreground, Destructive, and Sidebar Primary. The palette is near-neutral. Destructive is the only strong chroma in light mode. Dark Sidebar Primary is the blue console accent. Confirmed elevation language is lifted overlays. Cards and dialogs currently separate with a hairline ring at 10% of Foreground, while menus, sheets, and toasts use compact shadows.

**Key Characteristics:**

- Square controls, even though the radius token remains 0.625rem
- Compact 32px default buttons and inputs, with 12px control type
- Neutral surfaces, with dark mode as a first-class theme
- Dense quote browsing: list rows, board cards, and a detail editor
- Carrier identity shown as a token swatch beside the carrier name

## Colors

Near-neutral operator palette. Light mode is paper-white surfaces with near-black type. Dark mode inverts those roles and keeps Destructive readable.

### Primary

- **Foreground** (oklch(0.145 0 0) light / oklch(0.985 0 0) dark): body text and icons.
- **Primary** (oklch(0.205 0 0) light / oklch(0.922 0 0) dark): filled buttons and default badges.

### Secondary

- **Sidebar Primary** (oklch(0.205 0 0) light / oklch(0.488 0.243 264.376) dark): console sidebar primary. The blue value appears in the dark theme.

### Tertiary

- **Destructive** (oklch(0.577 0.245 27.325) light / oklch(0.704 0.191 22.216) dark): irreversible or failed actions.

### Neutral

- **Background** (oklch(1 0 0) light / oklch(0.145 0 0) dark): app canvas, cards, popovers.
- **Muted** (oklch(0.97 0 0) light / oklch(0.269 0 0) dark): secondary fills, empty icon wells, table headers.
- **Muted Foreground** (oklch(0.556 0 0)): supporting copy.
- **Border** (oklch(0.922 0 0) light / oklch(1 0 0 / 10%) dark): inputs, tables, separators.
- **Ring** (oklch(0.52 0 0) light / oklch(0.62 0 0) dark): focus-visible rings. Computed contrast against Background is 5.51:1 light and 5.44:1 dark.

### Named Rules

**The Token Name Rule.** Use Background, Foreground, Destructive, and Sidebar Primary as the confirmed color names. Ordinary chrome stays neutral.

**The Ring Contrast Rule.** Keep Ring at or above 3:1 against Background in both themes.

## Typography

**Body Font:** system sans (ui-sans-serif, system-ui, sans-serif)
**Heading Font:** JetBrains Mono Variable for overlay and card titles
**Label/Mono Font:** JetBrains Mono Variable for IDs and technical values

Body copy is 16px system sans. Settings page titles and the Quotes list crumb are 18px medium sans. Overlay titles, card titles, and empty titles are 14px medium mono. Buttons, inputs, badges, and compact metadata use 12px. The 24px status bar uses 10px mono.

### Hierarchy

- **Title** (500, 18px, sans, line-height 1.3): settings, console, and Quotes browse headings.
- **Heading** (500, 14px, JetBrains Mono, line-height 1.3): dialog, sheet, card, and empty titles.
- **Body** (400, 16px, sans, line-height 1.5): default document text.
- **Label** (500, 12px, sans, line-height 1.3): buttons, inputs, badges, table cells, board metadata.
- **Mono** (400, 12px, JetBrains Mono, line-height 1.3): quote short IDs and vault paths.
- **Caption** (400, 10px, JetBrains Mono, line-height 1.3): status bar and initials that must fit a 20px avatar.

### Named Rules

**The Mono Label Rule.** Use JetBrains Mono for identifiers and overlay titles. Typeset confirmed JetBrains Mono as the heading face.

## Layout

The product shell is a full-viewport column: optional 40px superadmin top bar, a 48px icon activity rail, the main surface, and a 24px status bar. Below 768px the rail and status bar give way to a 48px menu header and a labeled navigation sheet, so the work surface keeps the full width. That header also carries the page title, back control, and page actions; remotes do not add a second breadcrumb bar. Settings and template library rails hide on that same breakpoint; settings uses a section picker and templates use Templates / Sections tabs. Settings content sits in a centered column capped near the medium screen width, with 16px padding on small screens and 24px from the medium step. Quote browse uses the remaining width. Quote detail splits a main editor and a properties rail on desktop, and a bottom sheet on smaller screens. Template and section editors keep a three-pane desk from 768px and, below that, a fitted canvas with Blocks and Inspect sheets.

Spacing rhythm is 4 / 8 / 16 / 24. Default control height is 32px; small buttons are 28px. Observed breakpoints follow the default 640px and 768px steps.

## Elevation & Depth

Confirmed language: lifted overlays. Observed system: cards and dialogs use a hairline ring at 10% of Foreground more than drop shadow. Menus, selects, and comboboxes use a medium shadow. Sheets and toasts use a large shadow. Hover on carrier and quote cards is a tonal Background change.

**Shadow Vocabulary**

- **Menu** (`0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)`): dropdown, select, combobox, context menu.
- **Sheet / toast** (`0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)`): side sheets and toast stack.
- **Card / dialog ring** (`0 0 0 1px` Foreground at 10%): default card and dialog edge.

### Named Rules

**The Overlay Lift Rule.** Separate menus, sheets, and toasts from the desk with compact shadows. Keep cards and confirm dialogs on hairline rings.

## Shapes

Controls, cards, badges, dialogs, and empty icon wells are square (0px radius). The 0.625rem radius token exists, and shipped primitives stay square. Borders are 1px. Focus uses a 1px ring, often at 50% opacity on buttons and inputs.

## Components

Compact square primitives from the shared UI library.

### Buttons

- **Character:** dense desk controls, 32px default height, 12px medium label, 10px horizontal padding.
- **Primary:** Primary fill, Primary Foreground text, hover at 80% fill.
- **Outline:** Background fill, Border stroke, Muted hover.
- **Focus:** visible ring in Ring, including keyboard focus.
- **Active:** 1px downward shift on non-popup buttons.
- **Disabled:** 50% opacity, no pointer events.
- **Invalid:** Destructive border and ring.

### Chips

- **Character:** 20px square badges, 12px medium, 8px horizontal padding.
- **Variants:** default Primary fill, secondary Muted fill, outline Border, Destructive wash.

### Cards / Containers

- **Character:** square panels with a 1px Foreground/10 ring and 16px internal spacing (12px at the small size).
- **Titles:** 14px medium JetBrains Mono.
- **Quote board cards:** status and owner controls sit above a title link.
- **Carrier cards:** type badge, color swatch from `--carrier-*` tokens, name, connection status.

### Inputs / Fields

- **Character:** square, 32px height, 1px Border, transparent fill (30% input fill in dark).
- **Focus:** Border and 50% Ring.
- **Invalid:** Destructive border and ring.
- **Disabled:** muted fill, 50% opacity.

### Navigation

- **Activity rail:** 48px, icon-only 36px buttons, tooltips for names.
- **Skip link:** visually hidden until focus, then jumps to the main landmark.
- **Status bar:** 24px, 10px mono, Muted fill.

## Do's and Don'ts

### Do:

- **Do** keep controls, cards, badges, and dialogs square (0px radius).
- **Do** keep JetBrains Mono on overlay titles, card titles, quote IDs, and the status bar.
- **Do** keep Ring at or above 3:1 against Background in light and dark themes.
- **Do** separate menus, sheets, and toasts with the menu and sheet shadows above.
- **Do** show carrier identity with `--carrier-*` tokens and a color swatch.

### Don't:

- **Don't** invent a second accent for ordinary chrome; stay on Background, Foreground, Destructive, and Sidebar Primary.
- **Don't** swap heading type away from JetBrains Mono.
- **Don't** restore hex accent bars on carrier cards.
- **Don't** drop visible keyboard focus rings.
- **Don't** round the shared buttons, inputs, or cards to the unused 0.625rem radius token.
