FROM oven/bun:1.3.5-alpine AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY projects/starboard/workers/browser/package.json ./projects/starboard/workers/browser/
RUN corepack enable && pnpm install --filter @workspace/browser-worker... --frozen-lockfile

FROM oven/bun:1.3.5-alpine AS runner
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/projects/starboard/workers/browser/node_modules ./projects/starboard/workers/browser/node_modules
COPY projects/starboard/workers/browser ./projects/starboard/workers/browser
WORKDIR /app/projects/starboard/workers/browser
ENV PORT=5401
EXPOSE 5401
CMD ["bun", "src/server.ts"]
