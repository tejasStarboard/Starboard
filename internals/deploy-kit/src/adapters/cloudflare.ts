import type { DeployContext, DeployPlan } from "../port"
import { BaseDeployAdapter } from "./base"

export class CloudflareDeployAdapter extends BaseDeployAdapter {
  readonly name = "cloudflare"

  plan(ctx: DeployContext): DeployPlan {
    return {
      adapter: this.name,
      targets: [
        { kind: "pages", name: "shell", dir: `${ctx.rootDir}/shell/dist` },
        {
          kind: "pages",
          name: "dashboard",
          dir: `${ctx.rootDir}/remotes/dashboard/dist`,
        },
        {
          kind: "pages",
          name: "settings",
          dir: `${ctx.rootDir}/remotes/settings/dist`,
        },
        {
          kind: "pages",
          name: "quotes",
          dir: `${ctx.rootDir}/remotes/quotes/dist`,
        },
        {
          kind: "container",
          name: "gateway",
          dockerfile: `${ctx.rootDir}/platform/gateway/Dockerfile`,
          context: ctx.rootDir,
        },
        {
          kind: "container",
          name: "auth",
          dockerfile: `${ctx.rootDir}/platform/auth/Dockerfile`,
          context: ctx.rootDir,
        },
        {
          kind: "container",
          name: "feature-flags",
          dockerfile: `${ctx.rootDir}/platform/feature-flags/Dockerfile`,
          context: ctx.rootDir,
        },
      ],
      notes: [
        "v1: emit Cloudflare Pages + Containers recipes under deploy/adapters/cloudflare",
        "Apply step is documented for CI; local apply is a no-op stub",
      ],
    }
  }
}
