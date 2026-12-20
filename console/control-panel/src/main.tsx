import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "@workspace/ui/globals.css"
import { HostAuthProvider } from "@workspace/auth/react"
import {
  AppQueryProvider,
  provideToastHostFromManager,
} from "@workspace/shell-kit"
import { Toaster, toast as uiToast } from "@workspace/ui/components/toast"

import { App } from "./App"
import {
  bootstrapRemoteContributions,
  registerFallbackNav,
} from "./bootstrap-remotes"
import { ThemeProvider } from "@/components/theme-provider"

provideToastHostFromManager(uiToast)
registerFallbackNav()
void bootstrapRemoteContributions()

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <Toaster>
        <HostAuthProvider>
          <AppQueryProvider>
            <App />
          </AppQueryProvider>
        </HostAuthProvider>
      </Toaster>
    </ThemeProvider>
  </StrictMode>
)
