import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "@workspace/ui/globals.css"
import {
  AppQueryProvider,
  provideToastHostFromManager,
} from "@workspace/shell-kit"
import { Toaster, toast as uiToast } from "@workspace/ui/components/toast"

import App from "./App"
import { register } from "./contributions"

provideToastHostFromManager(uiToast)
register()

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Toaster>
      <AppQueryProvider>
        <App />
      </AppQueryProvider>
    </Toaster>
  </StrictMode>
)
