import { describe, expect, test } from "vite-plus/test"

import {
  applyReverseEntityDiff,
  rebuildEntityAt,
  reverseEntityDiff,
} from "./entity-diff"

describe("entity history reverse diffs", () => {
  test("rebuilds an earlier document by applying newer diffs in order", () => {
    const created = {
      quote: { id: "q1", status: "draft", version: 1 },
      rfq: { subject: "A" },
      lanes: [{ id: "l1", originName: "SHA" }],
    }
    const saved = {
      quote: { id: "q1", status: "draft", version: 2 },
      rfq: { subject: "B" },
      lanes: [{ id: "l1", originName: "SHA" }],
    }
    const sent = {
      quote: { id: "q1", status: "sent", version: 2 },
      rfq: { subject: "B" },
      lanes: [{ id: "l1", originName: "NGB" }],
    }

    const savedDiff = reverseEntityDiff(created, saved)
    const sentDiff = reverseEntityDiff(saved, sent)

    expect(applyReverseEntityDiff(sent, sentDiff)).toEqual(saved)
    expect(
      applyReverseEntityDiff(applyReverseEntityDiff(sent, sentDiff), savedDiff)
    ).toEqual(created)

    const rows = [
      { id: "h3", diff: sentDiff, snapshot: null },
      { id: "h2", diff: savedDiff, snapshot: null },
      { id: "h1", diff: { ops: [] }, snapshot: null },
    ]
    expect(rebuildEntityAt(sent, rows, "h3")).toEqual(sent)
    expect(rebuildEntityAt(sent, rows, "h2")).toEqual(saved)
    expect(rebuildEntityAt(sent, rows, "h1")).toEqual(created)
  })

  test("falls back to a legacy snapshot when a reverse diff is missing", () => {
    const current = { quote: { status: "sent" } }
    const earlier = { quote: { status: "draft" } }
    const rows = [
      { id: "h2", diff: null, snapshot: current },
      { id: "h1", diff: null, snapshot: earlier },
    ]
    expect(rebuildEntityAt(current, rows, "h1")).toEqual(earlier)
  })
})
