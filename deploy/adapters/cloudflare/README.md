# Cloudflare adapter

`pnpm deploy:plan cloudflare` prints the plan from `@workspace/deploy-kit`.

- **Pages:** `product/shell`, `product/*-mfe` static builds
- **Containers:** `platform/gateway`, `platform/auth`, `platform/feature-flags` (and domain services when Dockerfiles exist)

Wire Cloudflare credentials in GitHub Environments before enabling the apply step in `.github/workflows/deploy-cloudflare.yml`.
