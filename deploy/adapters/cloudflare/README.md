# Cloudflare deploy adapter (v1)

Emitted by `@workspace/deploy-kit` `CloudflareDeployAdapter` / `DeployModule`.

## Targets

- **Pages:** `shell`, `remotes/*` static builds
- **Containers:** `platform/gateway`, `platform/auth` Bun images

## Local plan

```bash
pnpm exec tsx tooling/scripts/deploy-plan.ts cloudflare
```

Wire GitHub Actions in `.github/workflows/deploy-cloudflare.yml` to build and publish.
Do not commit secrets; use GitHub Environments + Cloudflare API tokens.
