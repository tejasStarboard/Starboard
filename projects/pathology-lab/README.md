# pathology-lab

Second quoting product in [tejasStarboard/Starboard](https://github.com/tejasStarboard/Starboard). Packages use distinct names such as `@pathology-lab/quotes-svc` so they can live in the same workspace as Starboard.

Folders:

- `product/` — pathology launcher (`:5120`) for `@workspace/product-shell`, plus the quotes remote (`:5124`)
- `services/` — pathology quotes API (`:5320`)
- `workers/`
- `domains/` — pathology quoting pack (`@pathology-lab/quotes`)

Default `pnpm dev` still runs Starboard. Stop Starboard first, then:

```bash
cp projects/pathology-lab/product/shell/.env.example projects/pathology-lab/product/shell/.env
pnpm dev:pathology
```

Open [http://localhost:5120](http://localhost:5120). Gateway stays on `:5200` and points quotes at `:5320`. Do not run Starboard and pathology on the shared gateway at the same time.
