# starboard

Engineer monorepo template: **Vite Module Federation** microfrontends + **Bun/Hono** backend + **adapter/registry** platform modules.

## Stack (v1)

| Layer | Choice |
| --- | --- |
| Package manager | pnpm + Turborepo |
| Shell / remotes | Vite + TanStack Router + `@module-federation/vite` |
| Shell chrome | Activity bar, top bar, status bar + toast host via `@workspace/shell-kit` |
| Modules | Platform **libraries** (ports + adapters) |
| Platform | Platform **processes** (`gateway`, `auth`) |
| Services | Engineer-built domain APIs |
| Auth | Better Auth |
| DB | Drizzle ORM |
| Cache | Upstash (memory fallback) |
| Storage | S3-compatible |
| Observability | Sentry (noop fallback) |
| Analytics | Mixpanel (noop fallback) |
| Audit | Custom (memory / Drizzle) |
| AI | Vercel AI SDK on gateway |
| Feature flags | Own `platform/feature-flags` (memory / HTTP adapters) |
| Deploy | Cloudflare adapter (Pages + Containers); Docker stub |
| CI | GitHub Actions |

## Day 0

```bash
pnpm install
cp .env.example .env
cp shell/.env.example shell/.env
pnpm infra:up          # optional: Postgres + RustFS (S3)
pnpm dev               # shell :5100, remotes, gateway, auth
```

Open [http://localhost:5100](http://localhost:5100).

## Boundaries

| Folder | Meaning | Runs? | Who edits |
| --- | --- | --- | --- |
| `remotes/` | Client UIs (MF) | Dev servers | Engineer |
| `services/` | Client domain APIs | Yes | Engineer |
| `modules/` | Platform libraries (AuthPort, DbPort, …) | No | Template |
| `platform/` | Platform processes (gateway, auth) | Yes | Template |
| `internals/` | Template kits (ui, shell-kit, mf, api-client, …) | No | Template |
| `shell/` | MF host + auth chrome | Dev server | Rare |

- Not every remote needs a service.
- Not every service needs a frontend.
- Remotes talk to `platform/gateway` over HTTP (via `@workspace/api-client`).

## Scaffold

```bash
pnpm gen:remote    # remotes/<name> + shell MF wiring
pnpm gen:service   # services/<name> Bun/Hono API (+ optional gateway proxy)
```

Remotes and services are independent — add a service only when the domain needs its own API.

## Provider swap

Each module exposes a **port** (interface + `InjectionToken`), **adapter classes**, and a **`ModuleProvider`**. The composition root (`platform/gateway` bootstrap) binds implementations into `@workspace/module-kit`'s `ServiceContainer` from `@workspace/config` env.

## Process layering

Platform/service HTTP processes use **Controller → Manager → Service (→ DAO)**:

| Layer | Responsibility |
| --- | --- |
| Controller | HTTP: validate, status codes, call manager |
| Manager | Use-case orchestration |
| Service | Domain logic (may call module ports) |
| DAO | Persistence (optional) |

## Layout

```text
shell/
remotes/
services/                 # Engineer domain APIs
modules/                  # platform libraries
platform/gateway|auth|feature-flags  # platform processes
internals/ui|shell-kit|mf|api-client|deploy-kit
contracts/openapi
deploy/adapters/…
turbo/generators
```

## Scripts

- `pnpm build` — shell, remotes, modules, internals, platform  
- `pnpm dev` — shell + remotes + platform processes  
- `pnpm dev:web` — shell + remotes only  
- `pnpm dev:platform` — gateway + auth only  
- `pnpm gen:remote` — scaffold `remotes/<name>` + wire shell  
- `pnpm gen:service` — scaffold `services/<name>` (+ optional gateway proxy)  
- `pnpm dev:services` — run all domain services  
- `pnpm deploy:plan cloudflare` — print deploy plan  

