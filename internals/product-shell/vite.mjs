import { resolve } from "node:path"

import { federation } from "@module-federation/vite"
import { tanstackRouter } from "@tanstack/router-plugin/vite"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { federationShared } from "@workspace/mf/shared"
import { defineConfig } from "vite"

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

/** Vite config shared by every product shell launcher. */
export function defineProductShellConfig(resolveOptions) {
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
        alias: [
          {
            find: "@shell-host/remotes.manifest",
            replacement: resolve(productSrc, "remotes.manifest.ts"),
          },
          {
            find: "@shell-host/load-remote",
            replacement: resolve(productSrc, "lib/load-remote.ts"),
          },
          {
            find: "@shell-host/fallback-nav",
            replacement: resolve(productSrc, "lib/fallback-nav.ts"),
          },
          {
            find: "@shell-host/routeTree.gen",
            replacement: resolve(productSrc, "routeTree.gen.ts"),
          },
          { find: /^@\//, replacement: `${sharedSrc}/` },
        ],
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
