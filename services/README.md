# services/

**Client / domain APIs** that Engineers build for a project.

## vs modules / platform / remotes

| | `modules/` | `platform/` | `services/` | `remotes/` |
| --- | --- | --- | --- | --- |
| What | Libraries (ports/adapters) | Platform HTTP processes | Engineer domain APIs | Federated UIs |
| Examples | `auth`, `db`, `cache` | `gateway`, `auth` | `billing`, `quotes-api` | `dashboard`, `quotes` |
| Who | Template | Template | Engineer | Engineer |

## Scaffold

```bash
pnpm gen:service
```

Creates `services/<name>` (Bun + Hono), assigns a port in `tooling/dev-ports.json` (from 5300), and optionally proxies from `platform/gateway`.

```bash
pnpm --filter @workspace/<name> dev
# or all services:
pnpm dev:services
```

Depend on `@workspace/*` modules as needed. Prefer going through the gateway when you want a single public edge.
