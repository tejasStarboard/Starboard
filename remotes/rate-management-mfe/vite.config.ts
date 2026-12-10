import { resolve } from "node:path"

import { federation } from "@module-federation/vite"
import { tanstackRouter } from "@tanstack/router-plugin/vite"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { remoteOrigin, devPorts } from "@workspace/mf/ports"
import { federationShared } from "@workspace/mf/shared"
import { defineConfig } from "vite"

const port = 5106
const gateway = "http://localhost:5200"

const gatewayProxy = {
  "/auth": gateway,
  "/orgs": gateway,
  "/session": gateway,
  "/ops": gateway,
  "/ai": gateway,
  "/health": gateway,
  "/flags": gateway,
  "/api/v1": gateway,
} as const

export default defineConfig({
  plugins: [
    tanstackRouter({
      target: "react",
      autoCodeSplitting: true,
      routesDirectory: "./src/routes",
      generatedRouteTree: "./src/routeTree.gen.ts",
      // Prevent route HMR from patching the shell's window.__TSR_ROUTER__.
      codeSplittingOptions: { addHmr: false },
    }),
    // Remotes render inside the shell: React Refresh must use the host runtime.
    react({ reactRefreshHost: remoteOrigin(devPorts.shell) }),
    tailwindcss(),
    federation({
      name: "rate-management-mfe",
      filename: "remoteEntry.js",
      dts: false,
      exposes: {
        "./App": "./src/App.tsx",
        "./routeTree": "./src/routeTree.gen.ts",
        "./contributions": "./src/contributions.ts",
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
    cors: true,
    proxy: { ...gatewayProxy },
  },
  preview: {
    port,
    strictPort: true,
    cors: true,
    proxy: { ...gatewayProxy },
  },
  build: {
    target: "chrome89",
    cssCodeSplit: false,
  },
  base: `http://localhost:${port}/`,
})
