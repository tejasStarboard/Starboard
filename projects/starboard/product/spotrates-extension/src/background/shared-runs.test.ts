import { describe, expect, test } from "vite-plus/test"

import { createSharedRuns } from "@/background/shared-runs"

function setup() {
  let time = 1_000
  let started = 0
  const share = createSharedRuns<number>(() => time)
  return {
    ask: (since: number, fail = false) =>
      share("lane", since, async () => {
        started += 1
        if (fail) throw new Error("No.")
        return started
      }),
    at: (next: number) => {
      time = next
    },
  }
}

describe("shared runs", () => {
  test("joins a search that is still running", async () => {
    const { ask } = setup()
    const first = ask(1_000)
    const second = ask(9_000)
    expect(await Promise.all([first, second])).toEqual([1, 1])
  })

  test("hands out a finished search only if it is new enough", async () => {
    const { ask, at } = setup()
    await ask(1_000)
    expect(await ask(500)).toBe(1)
    at(2_000)
    expect(await ask(2_000)).toBe(2)
  })

  test("searches again after a failure", async () => {
    const { ask } = setup()
    await expect(ask(0, true)).rejects.toThrow("No.")
    expect(await ask(0)).toBe(2)
  })
})
