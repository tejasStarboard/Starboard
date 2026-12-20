import { resolve } from "node:path"

import { federation } from "@module-federation/vite"
import { tanstackRouter } from "@tanstack/router-plugin/vite"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { federationShared } from "@workspace/mf/shared"
import { remoteEntryUrl } from "@workspace/mf/ports"
import { defineConfig, loadEnv } from "vite"

const port = 5108
const gateway = "http://localhost:5200"

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "")
  const featureFlagsMfeEntry =
    env.VITE_REMOTE_FEATURE_FLAGS_MFE_URL ?? remoteEntryUrl(5109)
  const adminMfeEntry = env.VITE_REMOTE_ADMIN_MFE_URL ?? remoteEntryUrl(5111)

  return {
    plugins: [
      tanstackRouter({
        target: "react",
        autoCodeSplitting: true,
        routesDirectory: "./src/routes",
        generatedRouteTree: "./src/routeTree.gen.ts",
      }),
      react(),
      tailwindcss(),
      federation({
        name: "control-panel",
        dts: false,
        remotes: {
          "feature-flags-mfe": {
            type: "module",
            name: "feature-flags-mfe",
            entry: featureFlagsMfeEntry,
          },
          "admin-mfe": {
            type: "module",
            name: "admin-mfe",
            entry: adminMfeEntry,
          },
        },
        shared: federationShared,
      }),
    ],
    resolve: {
      alias: {
        "@": resolve(import.meta.dirname, "./src"),
      },
    },
    server: {
      port,
      strictPort: true,
      origin: `http://localhost:${port}`,
      proxy: {
        // SPA owns /admin/* and /feature-flags/* — do not proxy those.
        "/auth": gateway,
        "/orgs": gateway,
        "/invites": gateway,
        "/session": gateway,
        "/ai": gateway,
        "/health": gateway,
        "/flags": gateway,
        // Gateway admin + domain services (e.g. /api/v1/admin/api-keys).
        "/api/v1": gateway,
      },
    },
    preview: {
      port,
      strictPort: true,
      proxy: {
        "/auth": gateway,
        "/orgs": gateway,
        "/invites": gateway,
        "/session": gateway,
        "/ai": gateway,
        "/health": gateway,
        "/flags": gateway,
        "/api/v1": gateway,
      },
    },
    build: {
      target: "chrome89",
    },
  }
})
