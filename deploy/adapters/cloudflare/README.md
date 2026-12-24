# Cloudflare adapter

Cloudflare deploy adapter for [tejasStarboard/Starboard](https://github.com/tejasStarboard/Starboard).

`pnpm deploy:plan cloudflare` prints the plan from `@workspace/deploy-kit`.

- **Pages:** `projects/starboard/product/shell`, `projects/starboard/product/*-mfe` static builds
- **Containers:** `platform/gateway`, `platform/auth`, `platform/feature-flags` (and domain services when Dockerfiles exist)

Wire Cloudflare credentials in GitHub Environments before enabling the apply step in `.github/workflows/deploy-cloudflare.yml`.
