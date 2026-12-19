import { resolve } from "node:path"

import { federation } from "@module-federation/vite"
import { tanstackRouter } from "@tanstack/router-plugin/vite"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { federationShared } from "@workspace/mf/shared"
import { remoteEntryUrl } from "@workspace/mf/ports"
import { defineConfig, loadEnv } from "vite"

const port = 5100
const gateway = "http://localhost:5200"

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "")
  const quotesMfeEntry = env.VITE_REMOTE_QUOTES_MFE_URL ?? remoteEntryUrl(5104)
  const settingsMfeEntry =
    env.VITE_REMOTE_SETTINGS_MFE_URL ?? remoteEntryUrl(5105)
  const rateManagementMfeEntry =
    env.VITE_REMOTE_RATE_MANAGEMENT_MFE_URL ?? remoteEntryUrl(5106)
  const crmMfeEntry = env.VITE_REMOTE_CRM_MFE_URL ?? remoteEntryUrl(5103)
  const osMfeEntry =
    env.VITE_REMOTE_OS_MFE_URL ?? remoteEntryUrl(5107)
  const networkMfeEntry =
    env.VITE_REMOTE_NETWORK_MFE_URL ?? remoteEntryUrl(5101)
  const billingMfeEntry =
    env.VITE_REMOTE_BILLING_MFE_URL ?? remoteEntryUrl(5102)
  const analyticsMfeEntry =
    env.VITE_REMOTE_ANALYTICS_MFE_URL ?? remoteEntryUrl(5110)
  const templatesMfeEntry =
    env.VITE_REMOTE_TEMPLATES_MFE_URL ?? remoteEntryUrl(5112)
  const bookingsMfeEntry =
    env.VITE_REMOTE_BOOKINGS_MFE_URL ?? remoteEntryUrl(5113)
  // <turbo-gen:remote-entries>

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
        name: "shell",
        dts: false,
        remotes: {
          "quotes-mfe": {
            type: "module",
            name: "quotes-mfe",
            entry: quotesMfeEntry,
          },
          "settings-mfe": {
            type: "module",
            name: "settings-mfe",
            entry: settingsMfeEntry,
          },
          "rate-management-mfe": {
            type: "module",
            name: "rate-management-mfe",
            entry: rateManagementMfeEntry,
          },
          "crm-mfe": {
            type: "module",
            name: "crm-mfe",
            entry: crmMfeEntry,
          },
          "os-mfe": {
            type: "module",
            name: "os-mfe",
            entry: osMfeEntry,
          },
          "network-mfe": {
            type: "module",
            name: "network-mfe",
            entry: networkMfeEntry,
          },
          "billing-mfe": {
            type: "module",
            name: "billing-mfe",
            entry: billingMfeEntry,
          },
          "analytics-mfe": {
            type: "module",
            name: "analytics-mfe",
            entry: analyticsMfeEntry,
          },
          "templates-mfe": {
            type: "module",
            name: "templates-mfe",
            entry: templatesMfeEntry,
          },
          "bookings-mfe": {
            type: "module",
            name: "bookings-mfe",
            entry: bookingsMfeEntry,
          },
          // <turbo-gen:remote-remotes>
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
        // Same-origin cookies for auth + platform APIs (shell → gateway).
        "/auth": gateway,
        "/orgs": gateway,
        "/session": gateway,
        "/ai": gateway,
        "/health": gateway,
        "/flags": gateway,
        // Domain services live under /api/v1/* (no SPA route collision).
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
