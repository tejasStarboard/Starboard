# Starboard

Industry-agnostic engineer monorepo: **Vite Module Federation** microfrontends, **Bun/Hono** backends, and **adapter/registry** platform modules.

Repository: [github.com/tejasStarboard/Starboard](https://github.com/tejasStarboard/Starboard)

This workspace is a product-agnostic template. Starboard is the default product in `projects/starboard`. Pathology Lab is the second product in `projects/pathology-lab`. Starboard rebuild notes live in [`projects/starboard/.project`](projects/starboard/.project/README.md).

```bash
git clone https://github.com/tejasStarboard/Starboard.git
cd Starboard
```

## Stack (v1)

| Layer                    | Choice                                                                    |
| ------------------------ | ------------------------------------------------------------------------- |
| Package manager          | pnpm + Turborepo                                                          |
| Product / console UIs    | Vite + TanStack Router + `@module-federation/vite`                        |
| Shell chrome             | Activity bar, top bar, status bar + toast host via `@workspace/shell-kit` |
| Modules                  | Platform **libraries** (ports + adapters)                                 |
| Platform                 | Platform **processes** (`gateway`, `auth`, `feature-flags`)               |
| Services                 | Engineer-built domain APIs                                                |
| Auth                     | Better Auth                                                               |
| DB                       | Drizzle ORM                                                               |
| Cache                    | Upstash (memory fallback)                                                 |
| Storage                  | S3-compatible                                                             |
| Observability            | Sentry (noop fallback)                                                    |
| Analytics                | Mixpanel (noop fallback)                                                  |
| Audit                    | Custom (memory / Drizzle)                                                 |
| AI                       | Vercel AI SDK on gateway                                                  |
| Feature flags            | Own `platform/feature-flags` (memory / HTTP adapters)                     |
| Jobs                     | `@workspace/jobs` (memory / DBOS adapter shell)                           |
| Billing / email / search | Ports with memory adapters (Stripe-shaped, providers, search engine)      |
| Deploy                   | Cloudflare adapter (Pages + Containers); Docker stub                      |
| CI                       | GitHub Actions                                                            |

## Day 0

```bash
pnpm install
cp .env.example .env
cp projects/starboard/product/shell/.env.example projects/starboard/product/shell/.env
pnpm infra:up          # optional: Postgres + RustFS (S3)
pnpm db:migrate        # Drizzle phases: auth → … → crm (see modules/db/README.md)
pnpm dev               # product :5100, console :5108, remotes, gateway, auth
```

Open [http://localhost:5100](http://localhost:5100) (product) or [http://localhost:5108](http://localhost:5108) (console).

## Platform modules (template)

Gateway boots shared ports from env (`JOBS_*`, `BILLING_*`, `EMAIL_*`, `SEARCH_*`, `RATE_LIMIT_*`, `USAGE_*`, `NOTIFICATIONS_*`). Defaults are in-memory. Real adapters: Resend (`EMAIL_PROVIDER=resend`), Stripe (`BILLING_PROVIDER=stripe` + `POST /webhooks/stripe`), rate-limit via cache/`incr`. Public partner surface: `/public/v1` (Bearer API keys from `PUBLIC_API_KEYS`). Auth supports org invites (`POST /orgs/:id/invites`, `POST /invites/accept`) with seat checks via `BillingPort.getEntitlements`.

## Runtime versions

Pins live in [`tooling/runtime-versions.json`](tooling/runtime-versions.json). Keep Docker tags, `package.json` `engines` / `packageManager`, version files, CI, and generator templates on the same numbers when bumping.

| Tool   | Pin       | Local                                                                                                           |
| ------ | --------- | --------------------------------------------------------------------------------------------------------------- |
| Node   | `24`      | `.nvmrc` / `.node-version` — `nvm use` in this repo loads 24; leave your global nvm default (e.g. 22) unchanged |
| pnpm   | `11.25.0` | `packageManager` + Corepack                                                                                     |
| Bun    | `1.3.5`   | `.bun-version`; Docker `oven/bun:1.3.5-alpine`                                                                  |
| Python | `3.12`    | `.python-version`; Docker `uv:python3.12-…`                                                                     |

## Boundaries

| Folder                      | Meaning                                               | Runs?       | Who edits |
| --------------------------- | ----------------------------------------------------- | ----------- | --------- |
| `projects/<name>/product/`  | Customer host (`shell`) + MF remotes as siblings      | Dev servers | Engineer  |
| `console/`                  | Admin host (`control-panel`) + MF remotes as siblings | Dev servers | Engineer  |
| `projects/<name>/services/` | Client domain APIs (frontend-facing via gateway)      | Yes         | Engineer  |
| `projects/<name>/workers/`  | Background job hosts (DBOS launch; no gateway)        | Yes         | Engineer  |
| `domains/`                  | Template kernels (quotes, bookings, catalog, CRM, documents) | No    | Template  |
| `modules/`                  | Platform libraries (AuthPort, JobsPort, …)            | No          | Template  |
| `platform/`                 | Platform processes (gateway, auth, feature-flags)     | Yes         | Template  |
| `internals/`                | Template kits (ui, product-shell, shell-kit, mf, …)   | No          | Template  |

- **UI is fixed:** `projects/*/product/*` and `console/*` stay Vite + Module Federation + React.
- Default `pnpm dev` runs Starboard (`projects/starboard`). Pathology uses `pnpm dev:pathology` (shell `:5120`, quotes-svc `:5320`). Stop one product before starting the other; both share gateway `:5200`.
- **Services/workers are polyglot:** `pnpm gen:service` / `gen:worker` ask for **Bun** (Hono) or **Python** (FastAPI). Shared contract: `PORT`, `GET /health`, Dockerfile; gateway proxies by URL regardless of language.
- Python scaffolds need **[uv](https://docs.astral.sh/uv/)** on `PATH` for `pnpm --filter … dev`.
- Not every remote needs a service.
- Not every service needs a frontend.
- Remotes talk to `platform/gateway` over HTTP (via `@workspace/api-client`).
- Services enqueue long work via `@workspace/jobs`; workers run it.

## Scaffold

```bash
pnpm gen:project   # projects/<name>/{product,services,workers,domains}
pnpm gen:remote    # projects/<project>/product/<name>-mfe + that project's shell MF wiring
pnpm gen:service   # projects/<project>/services/<name>-svc (bun|python) (+ optional gateway proxy)
pnpm gen:worker    # projects/<project>/workers/<name> health host (bun|python; no gateway proxy)
pnpm gen:reset     # remove project code; keep template skeleton (type RESET)
```

Remotes and services are independent — add a service only when the domain needs its own API. Workers are independent fleets; start with one and add another only for isolation (e.g. browser vs light jobs).

## Fork to a new product

1. Copy this repo.
2. Run `pnpm gen:reset` and type `RESET` — deletes project remotes, services, worker packages, project domains, and product-only console remotes; keeps `modules/`, `platform/`, `internals/`, hosts (`projects/*/product/shell`, `console/control-panel`, `feature-flags-mfe`), and empty project `workers/`.
3. Scaffold the new product: `pnpm gen:project` if needed, then `pnpm gen:remote`, `pnpm gen:service`, `pnpm gen:worker` as needed.

## Provider swap

Each module exposes a **port** (interface + `InjectionToken`), **adapter classes**, and a **`ModuleProvider`**. The composition root (`platform/gateway` bootstrap) binds implementations into `@workspace/module-kit`'s `ServiceContainer` from `@workspace/config` env.

## Process layering

Platform/service HTTP processes use **Controller → Manager → Service (→ DAO)**:

| Layer      | Responsibility                             |
| ---------- | ------------------------------------------ |
| Controller | HTTP: validate, status codes, call manager |
| Manager    | Use-case orchestration                     |
| Service    | Domain logic (may call module ports)       |
| DAO        | Persistence (optional)                     |

## Layout

```text
projects/starboard/
  product/shell + remotes     # Starboard launcher for @workspace/product-shell
  services/                   # Starboard domain APIs
  workers/                    # Starboard job hosts
  domains/quotes              # freight quote pack
  domains/bookings            # freight booking pack
  domains/contract            # freight contract pack
  domains/crm                 # freight CRM pack
  domains/geodata             # UN/LOCODE catalog
  .project/                   # Starboard rebuild notes and tickets
projects/pathology-lab/       # second product
console/                      # admin MF host + remotes
domains/quotes                # quoting kernel
domains/bookings              # booking kernel
domains/catalog               # catalog kernel
domains/crm                   # CRM kernel
domains/documents             # document kernel
modules/                      # platform libraries
platform/gateway|auth|feature-flags
internals/ui|product-shell|shell-kit|mf|api-client|deploy-kit
contracts/openapi
deploy/adapters/
turbo/generators
```

## Scripts

- `pnpm build` — product, modules, internals, platform
- `pnpm dev` — Starboard product + console + platform + services + workers
- `pnpm dev:remote quotes-mfe` — one remote, its host shell, gateway/auth/flags, and the services it calls
- `pnpm dev:web` — Starboard product shell + remotes only
- `pnpm dev:console` — console host + remotes + product shell (login) + gateway + auth + feature-flags
- `pnpm dev:platform` — gateway + auth + feature-flags
- `pnpm dev:pathology` — Pathology Lab packages (shell `:5120`, quotes-svc `:5320`)
- `pnpm gen:project` — scaffold `projects/<name>`
- `pnpm gen:remote` — scaffold `projects/<project>/product/<name>-mfe` + wire that project's shell
- `pnpm gen:service` — scaffold `projects/<project>/services/<name>-svc` (Bun or Python; optional gateway proxy)
- `pnpm gen:worker` — scaffold `projects/<project>/workers/<name>` (Bun or Python)
- `pnpm gen:reset` — scrub project code back to the template
- `pnpm dev:services` — run Starboard domain services
- `pnpm dev:workers` — run Starboard workers
- `pnpm deploy:plan cloudflare` — print deploy plan
