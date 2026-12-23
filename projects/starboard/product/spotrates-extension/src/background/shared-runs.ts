type Run<T> = { startedAt: number; done: boolean; result: Promise<T> }

/**
 * Lets the quote page and the panel ask for one search and get one answer. A
 * search still running is always joined; a finished one is handed out only if
 * it began at or after `since`.
 */
export function createSharedRuns<T>(now: () => number = Date.now) {
  const runs = new Map<string, Run<T>>()

  return function share(
    key: string,
    since: number,
    start: () => Promise<T>
  ): Promise<T> {
    const known = runs.get(key)
    if (known && (!known.done || known.startedAt >= since)) return known.result

    const run = { startedAt: now(), done: false, result: start() }
    runs.set(key, run)
    run.result.then(
      () => {
        run.done = true
      },
      // A failure is not an answer to hand out again.
      () => {
        if (runs.get(key) === run) runs.delete(key)
      }
    )
    return run.result
  }
}
