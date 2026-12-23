import { resolve } from "node:path"
import { crx } from "@crxjs/vite-plugin"
import { tanstackRouter } from "@tanstack/router-plugin/vite"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

import manifest from "./manifest.config.ts"

export default defineConfig({
  plugins: [
    tanstackRouter({
      target: "react",
      autoCodeSplitting: true,
      quoteStyle: "double",
    }),
    react(),
    tailwindcss(),
    crx({ manifest }),
  ],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    ws: {
      protocol: "ws",
      host: "127.0.0.1",
      clientPort: 5173,
    },
    cors: {
      origin: [/chrome-extension:\/\//],
    },
  },
})
