import { resolve } from "node:path"

import { federation } from "@module-federation/vite"
import { tanstackRouter } from "@tanstack/router-plugin/vite"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { federationShared } from "@workspace/mf/shared"
import { defineConfig } from "vite"

type FederationRemote = {
  type: "module"
  name: string
  entry: string
}

const gateway = "http://localhost:5200"
const gatewayProxy = {
  "/auth": gateway,
  "/orgs": gateway,
  "/invites": gateway,
  "/session": gateway,
  "/ai": gateway,
  "/health": gateway,
  "/flags": gateway,
  "/api/v1": gateway,
}

type ProductShellOptions = {
  port: number
  federationName: string
  remotes: Record<string, FederationRemote>
}

/** Vite config shared by every product shell launcher. */
export function defineProductShellConfig(
  resolveOptions: (env: { mode: string }) => ProductShellOptions
) {
  const productDir = process.cwd()
  const sharedSrc = resolve(
    productDir,
    "../../../../internals/product-shell/src"
  )
  const productSrc = resolve(productDir, "./src")

  return defineConfig(({ mode }) => {
    const options = resolveOptions({ mode })
    return {
      plugins: [
        tanstackRouter({
          target: "react",
          autoCodeSplitting: true,
          routesDirectory: resolve(sharedSrc, "routes"),
          generatedRouteTree: resolve(productSrc, "routeTree.gen.ts"),
        }),
        react(),
        tailwindcss(),
        federation({
          name: options.federationName,
          dts: false,
          remotes: options.remotes,
          shared: federationShared,
        }),
      ],
      resolve: {
        alias: {
          "@shell-host/remotes.manifest": resolve(
            productSrc,
            "remotes.manifest.ts"
          ),
          "@shell-host/load-remote": resolve(productSrc, "lib/load-remote.ts"),
          "@shell-host/fallback-nav": resolve(
            productSrc,
            "lib/fallback-nav.ts"
          ),
          "@shell-host/routeTree.gen": resolve(productSrc, "routeTree.gen.ts"),
          "@": sharedSrc,
        },
      },
      server: {
        port: options.port,
        strictPort: true,
        origin: `http://localhost:${options.port}`,
        fs: { allow: [resolve(productDir, "../../../..")] },
        proxy: gatewayProxy,
      },
      preview: {
        port: options.port,
        strictPort: true,
        proxy: gatewayProxy,
      },
      build: {
        target: "chrome89",
      },
    }
  })
}
