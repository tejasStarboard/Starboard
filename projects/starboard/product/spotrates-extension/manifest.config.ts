import { defineManifest } from "@crxjs/vite-plugin"

import { APP_MATCHES } from "./src/link/app-origin.ts"

// Public key. It fixes the extension's ID so the web app knows what to call;
// the ID in `@workspace/quotes/spot-link` comes from it.
const EXTENSION_KEY =
  "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAqU5GB/C4Ch1SOMWp8YGnwKCl4Ayedixd66X52cMt0ffSNYHHm6y+jDvKBODO/vdpR1iR9ar8QF3Jhsrqcdk/zTX4uuJms4jCSC/yHSlrc4ISVTxb0EPmpaHEruMjcIUPCLqiP/m63V/Hp59hHl8yFsgJBEeRoPKa7RNwukkUBFycRVFLtL5vAs08XGDaaMUQAFcg+4SZiaHbLXvqkkKGWCu3levHdWNELxjHptr1GwXBFUFToS+MbheSJ9u7hC4eCpPGc0gTf2vdMCnexX6t63DaqaMcatiuGJiPXtJSFBfGIWPescfr5VQfiN7pfIkhnw28IOIVK9kp4CCZQhlKtQIDAQAB"

const carrierMatches = [
  "https://maersk.com/*",
  "https://*.maersk.com/*",
  "https://msc.com/*",
  "https://*.msc.com/*",
  "https://hapag-lloyd.com/*",
  "https://*.hapag-lloyd.com/*",
  "https://one-line.com/*",
  "https://*.one-line.com/*",
  "https://oocl.com/*",
  "https://*.oocl.com/*",
]

export default defineManifest({
  manifest_version: 3,
  key: EXTENSION_KEY,
  externally_connectable: { matches: APP_MATCHES },
  name: "Spot Rates",
  description: "Quote ocean spot rates after you sign in to each carrier.",
  version: "0.0.1",
  minimum_chrome_version: "116",
  icons: {
    "16": "icons/icon16.png",
    "32": "icons/icon32.png",
    "48": "icons/icon48.png",
    "128": "icons/icon128.png",
  },
  action: {
    default_title: "Open Spot Rates",
    default_icon: {
      "16": "icons/icon16.png",
      "32": "icons/icon32.png",
    },
  },
  background: {
    service_worker: "src/background/index.ts",
    type: "module",
  },
  side_panel: {
    default_path: "sidepanel.html",
  },
  permissions: ["sidePanel", "storage", "tabs", "cookies"],
  host_permissions: [
    ...carrierMatches,
    "http://127.0.0.1:5311/*",
    "http://localhost:5311/*",
  ],
  content_scripts: [
    {
      matches: carrierMatches,
      js: ["src/content/index.ts"],
      run_at: "document_idle",
    },
    {
      matches: ["https://maersk.com/*", "https://*.maersk.com/*"],
      js: ["src/content/maersk-page-search.ts"],
      run_at: "document_idle",
      world: "MAIN",
    },
  ],
})
