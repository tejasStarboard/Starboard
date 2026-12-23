import { createFileRoute } from "@tanstack/react-router"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { useState } from "react"

import { ManageCarrierAction } from "@/components/carriers/carrier-login-actions"
import { CarrierSearchBar } from "@/components/carriers/carrier-search-bar"
import { CarrierSignOutDialog } from "@/components/carriers/carrier-sign-out-dialog"
import { CarrierStatusList } from "@/components/carriers/carrier-status-list"
import { CarrierStatusLoading } from "@/components/carriers/carrier-status-loading"
import { CarrierToolbar } from "@/components/carriers/carrier-toolbar"
import { useCarrierSessions } from "@/carriers/use-carrier-sessions"
import type { CarrierSession } from "@/carriers/use-carrier-sessions"
import { FREIGHT_MODE_LABELS } from "@/carriers/modes"
import { useCarrierList } from "@/hooks/use-carrier-list"
import { useModeCarriers } from "@/hooks/use-mode-carriers"

export const Route = createFileRoute("/sessions")({
  component: CarriersPage,
})

function CarriersPage() {
  const sessions = useCarrierSessions()
  const { mode, setMode, modeCarriers, visibleCarriers } = useModeCarriers(
    sessions.carriers
  )
  const list = useCarrierList(visibleCarriers)
  const [pendingSignOut, setPendingSignOut] = useState<CarrierSession | null>(
    null
  )

  return (
    <div className="flex flex-col gap-3 text-sm">
      <div className="flex items-center gap-1.5">
        <CarrierSearchBar
          className="min-w-0 flex-1"
          query={list.query}
          mode={mode}
          activeOnly={list.activeOnly}
          onQueryChange={list.setQuery}
          onModeChange={setMode}
          onActiveOnlyChange={list.setActiveOnly}
        />
        <CarrierToolbar
          reloadDisabled={sessions.busy || sessions.checking}
          onReload={() => {
            void sessions.reload()
          }}
        />
      </div>
      {!sessions.ready || sessions.checking ? (
        modeCarriers.length > 0 ? (
          <CarrierStatusLoading carriers={modeCarriers} />
        ) : (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>
                No carriers for {FREIGHT_MODE_LABELS[mode]}
              </EmptyTitle>
              <EmptyDescription>
                Pick another mode to see carrier logins.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )
      ) : list.visibleCarriers.length > 0 ? (
        <CarrierStatusList
          carriers={list.visibleCarriers}
          renderAction={(carrier) => (
            <ManageCarrierAction
              carrier={carrier}
              busy={sessions.busy}
              onSignIn={(carrierId) => {
                void sessions.openCarriers([carrierId])
              }}
              onSignOut={() => {
                setPendingSignOut(carrier)
              }}
            />
          )}
        />
      ) : (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>
              {visibleCarriers.length === 0
                ? `No carriers for ${FREIGHT_MODE_LABELS[mode]}`
                : "No carriers match this search"}
            </EmptyTitle>
            <EmptyDescription>
              {visibleCarriers.length === 0
                ? "Pick another mode to see carrier logins."
                : "Clear the search or filters to see every carrier."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      <CarrierSignOutDialog
        carrier={pendingSignOut}
        busy={sessions.busy}
        onCancel={() => setPendingSignOut(null)}
        onConfirm={() => {
          if (!pendingSignOut) {
            return
          }
          const carrierId = pendingSignOut.id
          setPendingSignOut(null)
          void sessions.signOutCarriers([carrierId])
        }}
      />
    </div>
  )
}
