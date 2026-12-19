import { spawn } from "node:child_process"

import type { DeployContext, DeployPlan } from "../port"
import { BaseDeployAdapter } from "./base"

function run(cmd: string, args: string[], cwd: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd,
      stdio: "inherit",
      env: process.env,
    })
    child.on("error", reject)
    child.on("exit", (code) => {
      if (code === 0) resolve()
      else reject(new Error(`${cmd} ${args.join(" ")} exited ${code}`))
    })
  })
}

export class CloudflareDeployAdapter extends BaseDeployAdapter {
  readonly name = "cloudflare"

  plan(ctx: DeployContext): DeployPlan {
    return {
      adapter: this.name,
      targets: [
        {
          kind: "pages",
          name: "shell",
          dir: `${ctx.rootDir}/projects/starboard/product/shell/dist`,
        },
        {
          kind: "pages",
          name: "control-panel",
          dir: `${ctx.rootDir}/console/control-panel/dist`,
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
        "apply() deploys Pages targets via wrangler when CLOUDFLARE_API_TOKEN is set",
        "Container targets are listed for follow-up (manual / CF Containers)",
      ],
    }
  }

  override async apply(plan: DeployPlan): Promise<void> {
    const token = process.env.CLOUDFLARE_API_TOKEN
    if (!token) {
      throw new Error(
        "CLOUDFLARE_API_TOKEN is required for cloudflare apply (set in env or CI secrets)"
      )
    }

    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID
    for (const target of plan.targets) {
      if (target.kind !== "pages") {
        console.info(
          `[deploy:cloudflare] skip container ${target.name} (follow-up)`
        )
        continue
      }
      const args = [
        "pages",
        "deploy",
        target.dir,
        "--project-name",
        target.name,
      ]
      if (accountId) {
        args.push("--account-id", accountId)
      }
      console.info(`[deploy:cloudflare] wrangler ${args.join(" ")}`)
      await run("npx", ["--yes", "wrangler", ...args], process.cwd())
    }
  }
}
