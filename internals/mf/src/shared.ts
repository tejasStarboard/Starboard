/** Shared deps for Module Federation host + remotes (singletons). */
export const federationShared = {
  react: { singleton: true, requiredVersion: "^19.0.0" },
  "react-dom": { singleton: true, requiredVersion: "^19.0.0" },
  "@tanstack/react-router": { singleton: true },
  "@tanstack/react-query": { singleton: true },
  "@workspace/shell-kit": { singleton: true },
  /** Session context + AuthBoundary must be one instance across shell/remotes. */
  "@workspace/auth/react": { singleton: true },
} as const
