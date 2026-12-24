# services/

**Client / domain APIs** for the Starboard product in [tejasStarboard/Starboard](https://github.com/tejasStarboard/Starboard). Language is a scaffold choice; the HTTP contract is shared. Other products keep the same layout under `projects/<project>/services`.

## vs modules / platform / product

|          | `modules/`                 | `platform/`             | `services/`                  | `product/`               |
| -------- | -------------------------- | ----------------------- | ---------------------------- | ------------------------ |
| What     | Libraries (ports/adapters) | Platform HTTP processes | Engineer domain APIs         | Host + federated UIs     |
| Examples | `auth`, `db`, `cache`      | `gateway`, `auth`       | `billing`, `quotes-svc`      | `shell`, `quotes-mfe`    |
| Who      | Template                   | Template                | Engineer                     | Engineer                 |
| Runtime  | TypeScript                 | TypeScript              | **Polyglot** (Bun or Python) | Fixed: Vite + MF + React |

`product/*` and `console/*` stay on Vite / Module Federation. Only `services/` and `workers/` pick a language at scaffold time.

## Scaffold

```bash
pnpm gen:service
# prompts: name → language (bun | python) → optional gateway proxy
```

Creates `projects/<project>/services/<name>` (Bun + Hono **or** Python + FastAPI), assigns a port in `tooling/dev-ports.json` (from 5300), and optionally proxies from `platform/gateway`. Choose the project when prompted.

```bash
pnpm --filter @workspace/<name> dev
# or all services:
pnpm dev:services
```

### Bun (default)

TypeScript package under `src/` (Controller → Manager → Service). May depend on `@workspace/*` modules.

### Python

FastAPI under `app/`. Thin `package.json` so Turbo/`pnpm` still run `dev` / `start`. Requires **[uv](https://docs.astral.sh/uv/)** on `PATH` and Python **3.12** (scaffold writes `.python-version`; same as Docker). `uv sync` then `pnpm --filter … dev`. Do not import TypeScript modules — use the gateway header contract instead.

Runtime pins for the monorepo (Node/Bun/pnpm/Python): see root README and `tooling/runtime-versions.json`.

| Header         | Meaning                  |
| -------------- | ------------------------ |
| `x-user-id`    | Authenticated user id    |
| `x-user-email` | User email               |
| `x-user-name`  | Display name (optional)  |
| `x-org-id`     | Active organization      |
| `x-member-id`  | Membership id (optional) |
| `x-superadmin` | `"1"` when superadmin    |

## Shared contract (any language)

- Bind `PORT` from env (see `tooling/dev-ports.json`)
- `GET /health` → `{ "ok": true, "service": "<name>" }`
- Ship a `Dockerfile`
- Prefer going through the gateway for a single public edge

Long-running work belongs in `workers/` (`pnpm gen:worker`) via jobs/DBOS, not in request handlers.
