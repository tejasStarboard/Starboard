/** Resolve a process-like env map without a hard Node type dependency. */
export function resolveEnvSource(
  source?: Record<string, string | undefined>
): Record<string, string | undefined> {
  if (source) return source
  const proc = (
    globalThis as { process?: { env?: Record<string, string | undefined> } }
  ).process
  return proc?.env ?? {}
}
