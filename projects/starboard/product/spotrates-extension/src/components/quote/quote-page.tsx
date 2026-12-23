import { useStore } from "@tanstack/react-form"
import { Link } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { Spinner } from "@workspace/ui/components/spinner"
import { useState } from "react"

import { AirQuoteForm } from "@/components/quote/air-quote-form"
import { FclRateResults } from "@/components/quote/fcl-rate-results"
import { LclQuoteForm } from "@/components/quote/lcl-quote-form"
import { QuoteForm } from "@/components/quote/quote-form"
import { QuoteFormPanel } from "@/components/quote/quote-form-panel"
import { QuoteSpotPrompt } from "@/components/quote/quote-spot-prompt"
import { useCarrierSessions } from "@/carriers/use-carrier-sessions"
import { useModeCarriers } from "@/hooks/use-mode-carriers"
import { useQuoteAutofill } from "@/hooks/use-quote-autofill"
import { isQuoteSearch } from "@/quote/quote-follow"
import type { QuoteFormValues } from "@/quote/quote-form-schema"
import { useFclRateSearch } from "@/quote/use-fcl-rate-search"
import { useQuoteForm } from "@/quote/use-quote-form"

const NEED_LOGIN =
  "Sign in to at least one carrier, then get the rate on that carrier’s site."

export function QuotePage() {
  const sessions = useCarrierSessions()
  const { mode, setMode, modeCarriers, signedInIds } = useModeCarriers(
    sessions.carriers
  )
  const search = useFclRateSearch(signedInIds)
  const [open, setOpen] = useState(true)
  const form = useQuoteForm((values) => {
    autofill.claim(values)
    void runSearch(values)
  })
  const values = useStore(form.store, (state) => state.values)
  const hasModeCarrier = modeCarriers.length > 0
  const hasSignedInModeCarrier = signedInIds.length > 0
  const checkingLogins = !sessions.ready || sessions.checking
  const canSearch = !checkingLogins && hasSignedInModeCarrier
  const needsLogin =
    !checkingLogins && hasModeCarrier && !hasSignedInModeCarrier

  const autofill = useQuoteAutofill({
    form,
    canSearch: mode === "fcl" && canSearch,
    onFill: (complete) => {
      setMode("fcl")
      setOpen(!complete)
    },
    onClear: () => {
      search.reset()
    },
    onFollow: (query, since) => void runSearch(query, since),
  })
  const fetching = search.searching || search.loadingMore
  const gettingRates = fetching || (autofill.waiting && checkingLogins)
  const { quote } = autofill
  // Typed here, so it is not the quote and its rates stay in the panel.
  const offQuote =
    quote && search.lastQuery && !isQuoteSearch(search.lastQuery, quote)

  async function runSearch(query: QuoteFormValues, since?: number) {
    setOpen(false)
    // With nothing to show, bring the form back.
    if (!(await search.runSearch(query, since))) setOpen(true)
  }

  return (
    <div className="flex flex-col gap-3 text-sm">
      <QuoteFormPanel
        open={open}
        mode={mode}
        values={values}
        onOpenChange={setOpen}
        onModeChange={setMode}
      >
        {mode === "lcl" ? (
          <LclQuoteForm />
        ) : mode === "air" ? (
          <AirQuoteForm />
        ) : (
          <QuoteForm
            form={form}
            searching={search.searching}
            canSearch={canSearch}
          />
        )}
      </QuoteFormPanel>
      {mode === "fcl" && quote && !gettingRates ? (
        <QuoteSpotPrompt
          quote={quote}
          disabled={!canSearch}
          onSearch={autofill.searchQuote}
        />
      ) : null}
      {mode === "fcl" && gettingRates ? (
        <p
          role="status"
          className="flex items-center gap-2 text-sm text-muted-foreground"
        >
          <Spinner aria-hidden />
          Getting rates…
        </p>
      ) : null}
      {mode === "fcl" && offQuote ? (
        <p className="text-xs text-muted-foreground">
          These differ from the quote, so they are not added to it.
        </p>
      ) : null}
      {mode === "fcl" && search.result ? (
        <FclRateResults
          key={search.searchGeneration}
          result={search.result}
          searching={fetching}
          range={search.range}
          onRangeChange={search.setRange}
        />
      ) : null}
      {needsLogin ? (
        <p className="text-xs text-muted-foreground">
          {NEED_LOGIN}{" "}
          <Button
            variant="link"
            size="sm"
            className="h-auto px-0 text-xs"
            nativeButton={false}
            render={<Link to="/sessions" />}
          >
            Manage carrier logins
          </Button>
        </p>
      ) : null}
    </div>
  )
}
