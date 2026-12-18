# `@workspace/db`

Drizzle schemas and migrations. **One PostgreSQL schema per domain** — do not dump product tables into `auth`.

| PostgreSQL schema                                  | Source                                                       | Contents                                                   |
| -------------------------------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------- |
| `auth`                                             | [`src/schema/auth.ts`](src/schema/auth.ts)                   | Better Auth tables, orgs, RBAC, invites, audit             |
| `carriers`                                         | [`src/schema/carriers.ts`](src/schema/carriers.ts)           | Carrier catalog + org credential metadata                  |
| `api` / `usage` / `billing` / `webhooks` / `flags` | platform domain files                                        | API keys, usage, entitlements, webhooks, flags             |
| `notifications`                                    | [`src/schema/notifications.ts`](src/schema/notifications.ts) | In-app notifications                                       |
| `admin`                                            | [`src/schema/admin.ts`](src/schema/admin.ts)                 | Console banners / announcements                            |
| `quotes`                                           | [`src/schema/quotes.ts`](src/schema/quotes.ts)               | RFQs, quotes, lanes/legs, charge lines, pricing, lifecycle |
| `email_sync`                                       | [`src/schema/email-sync.ts`](src/schema/email-sync.ts)       | Mailboxes + Graph inbound notifications                    |
| `geodata`                                          | [`src/schema/geodata.ts`](src/schema/geodata.ts)             | Locations, places, aliases, registry snapshot, trucking areas |

Cross-schema FKs are fine (e.g. `carriers.organization_carrier_credentials.organization_id` → `auth.organizations`).

## Named migration phases

Always generate with Drizzle Kit and a **custom `--name`** so files read as phases:

```bash
# From repo root (or modules/db)
pnpm --filter @workspace/db db:generate -- --name auth
pnpm --filter @workspace/db db:generate -- --name carriers

# Empty file for seeds / one-off SQL
pnpm --filter @workspace/db db:generate:custom -- --name carriers_seed
```

Current greenfield phases:

| File                        | Domain                               |
| --------------------------- | ------------------------------------ |
| `0000_auth.sql`             | identity / tenancy / RBAC            |
| `0001_carriers.sql`         | carriers schema DDL                  |
| `0002_carriers_seed.sql`    | catalog seed (custom)                |
| `0003_platform_domains.sql` | api, usage, billing, webhooks, flags |
| `0004_notifications.sql`    | notifications                        |
| `0005_admin.sql`            | admin messaging                      |
| `0006_quotes.sql`           | quotes domain (incl. short_id, labels) |
| `0007_email_sync.sql`       | email sync                           |
| `0008_geodata.sql`          | geodata (locations registry)         |

To **rebuild all phases from TypeScript schemas** (local greenfield only):

```bash
pnpm --filter @workspace/db exec node scripts/regenerate-phases.mjs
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
4. `pnpm --filter @workspace/db db:generate -- --name <domain>`.
5. Never hand-edit prior numbered migrations to “move” tables; generate a new phase (or reset local DBs and regenerate when the template is still greenfield).

## Imports

- Full schema / `createDrizzleDb`: `@workspace/db`
- Domain only: `@workspace/db/schema/auth`, `@workspace/db/schema/carriers`, `@workspace/db/schema/quotes`
- Legacy: `@workspace/db/auth-schema` → re-exports auth only (Better Auth adapter)
