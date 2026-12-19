import { resolve } from "node:path"

import { federation } from "@module-federation/vite"
import { tanstackRouter } from "@tanstack/router-plugin/vite"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { federationShared } from "@workspace/mf/shared"
import { remoteEntryUrl } from "@workspace/mf/ports"
import { defineConfig, loadEnv } from "vite"

const port = 5120
const gateway = "http://localhost:5200"

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "")
  const quotesMfeEntry = env.VITE_REMOTE_QUOTES_MFE_URL ?? remoteEntryUrl(5124)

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
        name: "pathology-lab-shell",
        dts: false,
        remotes: {
          "quotes-mfe": {
            type: "module",
            name: "quotes-mfe",
            entry: quotesMfeEntry,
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
        "/auth": gateway,
        "/orgs": gateway,
        "/session": gateway,
        "/ai": gateway,
        "/health": gateway,
        "/flags": gateway,
        "/api/v1": gateway,
      },
    },
    preview: {
      port,
      strictPort: true,
      proxy: {
        "/auth": gateway,
        "/orgs": gateway,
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
