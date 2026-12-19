# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary users are freight operators and forwarders. They work inside an organization workspace to quote lanes, apply sell margins, send offers, and record outcomes.

Console superadmins are a separate internal audience for orgs, keys, vault, messaging, and flags. That audience was not chosen as the primary user.

## Product Purpose

Starboard is a freight operating system. Quotes is the first finished working surface: operators create drafts, plan FCL, LCL, air, LTL, and FTL lanes, price charge lines, send quotes, revise them, and mark won, loss, or expired.

CRM, analytics, billing, network, OS, and several settings pages are in navigation and currently present honest empty states until those surfaces are built. Success means an operator can finish a quote without leaving the desk, and unfinished areas stay labeled as not ready.

## Positioning

The product is organized around a quote desk: list and board browsing, lane and load planning, rate options, pricing tiers, history, and booking requests. Neighboring generic CRMs or admin templates do not carry this freight quote lifecycle.

## Operating Context

Operators sign in, pick or create an organization, then work in the product shell at `/quotes` and `/settings`. Quote work uses coded terminals from the geodata catalog and free-text places for doors and cities. Carrier portal credentials live in Settings. Internal operators use the console at a separate host for tenant administration.

Local development serves the product shell on port 5100 and the console on port 5108.

## Capabilities and Constraints

Confirmed:

- Organization workspaces, membership, profile, and company settings
- Quote list, board, filters, detail editor, unsaved-draft guard, history restore, send, revise, outcome, and booking requests
- Pricing tiers and carrier credential cards
- Superadmin console for orgs, API keys, vault, messaging, webhooks, billing entitlements, audit, and health
- Unfinished product remotes and settings routes remain reachable and say they are not ready

Undecided:

- Exact customer segment language beyond freight operators and forwarders
- Which unfinished OS surfaces ship next

## Brand Commitments

The product name is Starboard. Chrome currently shows the lowercase wordmark `starboard`. Heading type is JetBrains Mono.

## Evidence on Hand

Working quote, settings, and console UI in this repo. No customer testimonials, case studies, or marketing claims are on hand and none should be invented.

## Product Principles

1. Quote work is the current job to finish; other OS surfaces stay honest until they work.
2. Operators should be able to open, edit, and leave a quote without losing track of unsaved changes.
3. Destructive admin actions need an explicit confirm.
4. Do not present unfinished navigation items as working tools.
5. Keep freight terms (lane, FCL, LCL, margin, carrier) as the product language.

## Accessibility & Inclusion

Keyboard skip-to-content and a main landmark are part of the shell. Focus rings need at least 3:1 contrast against the background. No additional accessibility standard was confirmed.
