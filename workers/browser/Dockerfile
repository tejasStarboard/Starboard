FROM oven/bun:1.3.5-alpine AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY workers/browser/package.json ./workers/browser/
RUN corepack enable && pnpm install --filter @workspace/browser-worker... --frozen-lockfile

FROM oven/bun:1.3.5-alpine AS runner
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/workers/browser/node_modules ./workers/browser/node_modules
COPY workers/browser ./workers/browser
WORKDIR /app/workers/browser
ENV PORT=5401
EXPOSE 5401
CMD ["bun", "src/server.ts"]
