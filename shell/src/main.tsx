import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "@workspace/ui/globals.css"
import { HostAuthProvider } from "@workspace/auth/react"
import { provideToastHostFromManager } from "@workspace/shell-kit"
import { Toaster, toast as uiToast } from "@workspace/ui/components/toast"

import { App } from "./App"
import { bootstrapRemoteContributions } from "./bootstrap-remotes"
import { ThemeProvider } from "@/components/theme-provider"

provideToastHostFromManager(uiToast)
void bootstrapRemoteContributions()

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <Toaster>
        <HostAuthProvider>
          <App />
        </HostAuthProvider>
      </Toaster>
    </ThemeProvider>
  </StrictMode>
)
