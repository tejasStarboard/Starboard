# workers/

**Background job hosts** for the Starboard product in [tejasStarboard/Starboard](https://github.com/tejasStarboard/Starboard). Separate processes launch the jobs runtime (DBOS) and run durable workflows. They are not proxied through the gateway. Language is a scaffold choice; the health contract is shared. Other products keep the same layout under `projects/<project>/workers`.

## vs services

|          | `services/`                | `workers/`         |
| -------- | -------------------------- | ------------------ |
| Traffic  | Frontend / API via gateway | Health checks only |
| Work     | Sync request/response      | Long async jobs    |
| Scaffold | `pnpm gen:service`         | `pnpm gen:worker`  |
| Runtime  | Bun or Python              | Bun or Python      |

`product/*` / `console/*` stay Vite + Module Federation. Only services and workers are polyglot.

## Scaffold

```bash
pnpm gen:worker
# prompts: name → language (bun | python)
# name: browser  →  projects/<project>/workers/browser
```

```bash
pnpm --filter @workspace/<name>-worker dev
# or all workers:
pnpm dev:workers
```

### Bun (default)

Hono health host under `src/`. Register workflows under `src/workflows/`; heavy runtime under `src/runtime/`. Wire `@workspace/jobs` / DBOS launch when ready.

### Python

FastAPI health host under `app/`. Thin `package.json` for Turbo. Requires **[uv](https://docs.astral.sh/uv/)** on `PATH` and Python **3.12** (scaffold writes `.python-version`; same as Docker). Put durable work under `app/workflows/`; launch DBOS Python from `app/main.py` when wired (stub only in the scaffold).

Runtime pins for the monorepo (Node/Bun/pnpm/Python): see root README and `tooling/runtime-versions.json`.

## Shared contract (any language)

- Bind `PORT` from env (ports from 5400 in `tooling/dev-ports.json`)
- `GET /health` and `GET /healthz` → `{ "ok": true, "service": "<name>-worker" }`
- Ship a `Dockerfile`
- No gateway proxy — not called by the product shell
