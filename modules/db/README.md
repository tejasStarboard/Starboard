# `@workspace/db`

Drizzle schemas and migrations for [tejasStarboard/Starboard](https://github.com/tejasStarboard/Starboard). **One PostgreSQL schema per domain.** Product tables stay out of `auth`.

Platform/template schemas migrate first. Product schemas follow.

| PostgreSQL schema                                  | Source                                                             | Contents                                                                                                                                                             |
| -------------------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth`                                             | [`src/schema/auth.ts`](src/schema/auth.ts)                         | Better Auth tables, orgs, RBAC, invites, audit                                                                                                                       |
| `audit`                                            | [`src/schema/audit.ts`](src/schema/audit.ts)                       | Rebuildable entity history                                                                                                                                           |
| `api` / `usage` / `billing` / `webhooks` / `flags` | platform domain files                                              | API keys, usage, entitlements, webhooks, flags                                                                                                                       |
| `notifications`                                    | [`src/schema/notifications.ts`](src/schema/notifications.ts)       | In-app notifications                                                                                                                                                 |
| `admin`                                            | [`src/schema/admin.ts`](src/schema/admin.ts)                       | Console banners / announcements                                                                                                                                      |
| `email_sync`                                       | [`src/schema/email-sync.ts`](src/schema/email-sync.ts)             | Mailboxes + Graph inbound notifications                                                                                                                              |
| `credentials`                                      | [`src/schema/credentials.ts`](src/schema/credentials.ts)           | Org integration credential metadata (Vault path only)                                                                                                                |
| `packs`                                            | [`src/schema/packs.ts`](src/schema/packs.ts)                       | Shared quote, booking, catalog, and CRM pack catalogs. Identity is `(kind, id)` so quote `freight`, booking `freight`, catalog `freight`, and CRM `freight` coexist. |
| `quotes`                                           | [`src/schema/quotes.ts`](src/schema/quotes.ts) (+ details helpers) | RFQs, quotes, charge lines, pricing, lifecycle. Product structure lives in `details` JSONB.                                                                          |
| `geodata`                                          | [`src/schema/geodata.ts`](src/schema/geodata.ts)                   | Locations, places, aliases, registry snapshot, trucking areas. Ranking and registry extras live in `details` JSONB.                                                  |
| `documents`                                        | [`src/schema/documents.ts`](src/schema/documents.ts)               | Pack-scoped document templates and reusable data sections. Identity includes `pack_kind` so quote `freight` and booking `freight` stay distinct.                     |
| `bookings`                                         | [`src/schema/bookings.ts`](src/schema/bookings.ts)                 | Booking kernel. Industry payload lives in `details` JSONB.                                                                                                           |
| `catalog`                                          | [`src/schema/catalog.ts`](src/schema/catalog.ts)                   | Catalog kernel. Industry payload lives in `details` JSONB. Starboard stores freight contracts there.                                                                 |
| `crm`                                              | [`src/schema/crm.ts`](src/schema/crm.ts)                           | CRM kernel. Packs own roles, pipeline extras, and rate-request payload in `details` JSONB.                                                                           |

Cross-schema FKs are fine (e.g. `credentials.organization_credentials.organization_id` → `auth.organizations`).

The Starboard carrier catalog lives in product code. Carrier portal logins store a Vault path on `credentials.organization_credentials` and put product identity in `metadata` (`{ kind: "carrier", slug }`).

## Named migration phases

Always generate with Drizzle Kit and a **custom `--name`** so files read as phases:

```bash
# From repo root (or modules/db)
pnpm --filter @workspace/db exec drizzle-kit generate --name auth
pnpm --filter @workspace/db exec drizzle-kit generate --name api
```

Current greenfield phases:

| File                        | Domain                                              |
| --------------------------- | --------------------------------------------------- |
| `0000_auth.sql`             | identity / tenancy / RBAC                           |
| `0001_audit.sql`            | audit entity history                                |
| `0002_api.sql`              | API keys                                            |
| `0003_usage.sql`            | usage metering                                      |
| `0004_billing.sql`          | billing entitlements                                |
| `0005_webhooks.sql`         | outbound webhooks                                   |
| `0006_flags.sql`            | feature flags                                       |
| `0007_notifications.sql`    | notifications                                       |
| `0008_admin.sql`            | admin messaging                                     |
| `0009_email_sync.sql`       | email sync                                          |
| `0010_credentials.sql`      | org integration credentials                         |
| `0011_packs.sql`            | shared quote and booking pack catalogs              |
| `0012_quotes.sql`           | quotes kernel; product tree in `details` JSONB      |
| `0013_geodata.sql`          | geodata catalog + `details` JSONB                   |
| `0014_documents.sql`        | pack-scoped document templates                      |
| `0015_bookings.sql`         | booking kernel; industry payload in `details`       |
| `0016_documents_canvas.sql` | template `pack_kind` and reusable document sections |
| `0017_catalog.sql`          | catalog kernel; industry payload in `details`       |
| `0018_catalog_active.sql`   | catalog item `is_active` for soft deactivation      |
| `0019_crm.sql`              | CRM kernel; industry payload in `details`           |

To **rebuild all phases from TypeScript schemas** (local greenfield only):

```bash
pnpm --filter @workspace/db db:generate:phases
# then reset DB and:
pnpm db:migrate
```

Apply:

```bash
pnpm db:migrate
```

## Adding a new domain

1. Add `src/schema/<domain>.ts` with `pgSchema("<domain>")` and tables.
2. Export it from `src/schema/index.ts`.
3. Add `"<domain>"` to `schemaFilter` in [`drizzle.config.ts`](drizzle.config.ts).
4. `pnpm --filter @workspace/db exec drizzle-kit generate --name <domain>`.
5. Never hand-edit prior numbered migrations to “move” tables; generate a new phase (or reset local DBs and regenerate when the template is still greenfield).

## Imports

- Full schema / `createDrizzleDb`: `@workspace/db`
- Domain only: `@workspace/db/schema/auth`, `@workspace/db/schema/credentials`, `@workspace/db/schema/packs`, `@workspace/db/schema/quotes`, `@workspace/db/schema/bookings`
- Legacy: `@workspace/db/auth-schema` → re-exports auth only (Better Auth adapter)
