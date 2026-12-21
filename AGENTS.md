# Agent notes

## Temporary / static data

Use **`./.tmp/`** (repo root) for static downloads, uploads, and any temporary local work. Prefer `.tmp/<topic>/…` (e.g. `.tmp/geodata/data/`). The directory is gitignored — do not commit it, and do not put scratch datasets under package folders (`projects/*/workers/`, `projects/*/services/`, etc.). `tmp/` is also gitignored and must not be committed.

Geodata UN/LOCODE example:

```bash
# place CSV at .tmp/geodata/data/code-list.csv, then from the worker package via filter:
pnpm --filter @workspace/geodata-worker job:load-registry -- ../../../../.tmp/geodata/data/code-list.csv --release 2025-1
```

## Layout

- Template packages stay at the repo root: `modules/`, `internals/`, `platform/`, `console/`, `domains/quotes` (quoting kernel), `domains/bookings` (booking kernel), `domains/catalog` (catalog kernel), `domains/crm` (CRM kernel).
- Shared product chrome, auth pages, and remote mounting live in `internals/product-shell`. Each product still launches `projects/<name>/product/shell` on its own port, with that product's remotes, nav, and branding.
- Starboard product code lives in `projects/starboard/{product,services,workers,domains}`, including the freight quote pack, the freight booking pack, the freight contract and CRM packs, and the UN/LOCODE geodata catalog.
- Pathology lab lives in `projects/pathology-lab/`. Default `pnpm dev` runs Starboard. Use `pnpm dev:pathology` for the pathology desk (`:5120` / quotes-svc `:5320`). Do not run both products on gateway `:5200` at the same time.

## Local dev

Start only the targeted remote unless the whole desk is required. Full `pnpm dev` / `bun run dev` / `pnpm dev:pathology` is expensive in RAM.

```bash
pnpm dev:remote quotes-mfe
pnpm dev:remote quotes-mfe bookings-mfe templates-mfe
pnpm dev:remote templates-mfe --dry-run
pnpm dev:remote bookings-mfe --extra @workspace/quotes-svc
```

Use `pnpm dev` or `pnpm dev:pathology` only when the user asks for everything or the work needs most remotes, services, and workers together.

## Geodata split

- **Catalog** (`/api/v1/geodata/locations/*`): coded terminals from UN/LOCODE (search, resolve, door→gateway).
- **Places** (`/api/v1/geodata/places/*`): Google Autocomplete / Details / Geocode for free-text doors and cities. Needs `GOOGLE_GEOCODE_API_KEY` or `GOOGLE_MAPS_API_KEY`.
