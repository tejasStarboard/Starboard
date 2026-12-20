import { defineProductShellConfig } from "@workspace/product-shell/vite"
import { remoteEntryUrl } from "@workspace/mf/ports"
import { loadEnv } from "vite"

const port = 5120

export default defineProductShellConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "")
  const quotesMfeEntry = env.VITE_REMOTE_QUOTES_MFE_URL ?? remoteEntryUrl(5124)
  // <turbo-gen:remote-entries>

  return {
    port,
    federationName: "pathology-lab-shell",
    remotes: {
      "quotes-mfe": {
        type: "module",
        name: "quotes-mfe",
        entry: quotesMfeEntry,
      },
      // <turbo-gen:remote-remotes>
    },
  }
})
