# `@workspace/db`

Drizzle schemas and migrations. **One PostgreSQL schema per domain** — do not dump product tables into `auth`.

Platform/template schemas migrate first. Product schemas follow.

| PostgreSQL schema                                  | Source                                                                                                              | Contents                                                                                                            |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `auth`                                             | [`src/schema/auth.ts`](src/schema/auth.ts)                                                                          | Better Auth tables, orgs, RBAC, invites, audit                                                                      |
| `audit`                                            | [`src/schema/audit.ts`](src/schema/audit.ts)                                                                        | Rebuildable entity history                                                                                          |
| `api` / `usage` / `billing` / `webhooks` / `flags` | platform domain files                                                                                               | API keys, usage, entitlements, webhooks, flags                                                                      |
| `notifications`                                    | [`src/schema/notifications.ts`](src/schema/notifications.ts)                                                        | In-app notifications                                                                                                |
| `admin`                                            | [`src/schema/admin.ts`](src/schema/admin.ts)                                                                        | Console banners / announcements                                                                                     |
| `email_sync`                                       | [`src/schema/email-sync.ts`](src/schema/email-sync.ts)                                                              | Mailboxes + Graph inbound notifications                                                                             |
| `credentials`                                      | [`src/schema/credentials.ts`](src/schema/credentials.ts)                                                            | Org integration credential metadata (Vault path only)                                                               |
| `quotes`                                           | [`src/schema/quotes.ts`](src/schema/quotes.ts) (+ details helpers, [`quotes-packs.ts`](src/schema/quotes-packs.ts)) | RFQs, quotes, charge lines, pricing, lifecycle, pack metadata. Product structure lives in `details` JSONB.          |
| `geodata`                                          | [`src/schema/geodata.ts`](src/schema/geodata.ts)                                                                    | Locations, places, aliases, registry snapshot, trucking areas. Ranking and registry extras live in `details` JSONB. |

Cross-schema FKs are fine (e.g. `credentials.organization_credentials.organization_id` → `auth.organizations`).

The Starboard carrier catalog lives in product code. Carrier portal logins store a Vault path on `credentials.organization_credentials` and put product identity in `metadata` (`{ kind: "carrier", slug }`).

## Named migration phases

Always generate with Drizzle Kit and a **custom `--name`** so files read as phases:

```bash
# From repo root (or modules/db)
pnpm --filter @workspace/db db:generate -- --name auth
pnpm --filter @workspace/db db:generate -- --name api
```

Current greenfield phases:

| File                     | Domain                                                        |
| ------------------------ | ------------------------------------------------------------- |
| `0000_auth.sql`          | identity / tenancy / RBAC                                     |
| `0001_audit.sql`         | audit entity history                                          |
| `0002_api.sql`           | API keys                                                      |
| `0003_usage.sql`         | usage metering                                                |
| `0004_billing.sql`       | billing entitlements                                          |
| `0005_webhooks.sql`      | outbound webhooks                                             |
| `0006_flags.sql`         | feature flags                                                 |
| `0007_notifications.sql` | notifications                                                 |
| `0008_admin.sql`         | admin messaging                                               |
| `0009_email_sync.sql`    | email sync                                                    |
| `0010_credentials.sql`   | org integration credentials                                   |
| `0011_quotes.sql`        | quotes kernel, pack metadata; product tree in `details` JSONB |
| `0012_geodata.sql`       | geodata catalog + `details` JSONB                             |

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
4. `pnpm --filter @workspace/db db:generate -- --name <domain>`.
5. Never hand-edit prior numbered migrations to “move” tables; generate a new phase (or reset local DBs and regenerate when the template is still greenfield).

## Imports

- Full schema / `createDrizzleDb`: `@workspace/db`
- Domain only: `@workspace/db/schema/auth`, `@workspace/db/schema/credentials`, `@workspace/db/schema/quotes`
- Legacy: `@workspace/db/auth-schema` → re-exports auth only (Better Auth adapter)
