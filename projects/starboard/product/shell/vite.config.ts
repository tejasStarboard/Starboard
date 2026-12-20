import { defineProductShellConfig } from "@workspace/product-shell/vite"
import { remoteEntryUrl } from "@workspace/mf/ports"
import { loadEnv } from "vite"

const port = 5100

export default defineProductShellConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "")
  const quotesMfeEntry = env.VITE_REMOTE_QUOTES_MFE_URL ?? remoteEntryUrl(5104)
  const settingsMfeEntry =
    env.VITE_REMOTE_SETTINGS_MFE_URL ?? remoteEntryUrl(5105)
  const rateManagementMfeEntry =
    env.VITE_REMOTE_RATE_MANAGEMENT_MFE_URL ?? remoteEntryUrl(5106)
  const crmMfeEntry = env.VITE_REMOTE_CRM_MFE_URL ?? remoteEntryUrl(5103)
  const osMfeEntry = env.VITE_REMOTE_OS_MFE_URL ?? remoteEntryUrl(5107)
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
    port,
    federationName: "shell",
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
  }
})
