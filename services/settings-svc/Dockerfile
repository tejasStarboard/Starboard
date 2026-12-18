FROM oven/bun:1.3.5-alpine AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY services/settings-svc/package.json ./services/settings-svc/
RUN corepack enable && pnpm install --filter @workspace/settings-svc... --frozen-lockfile

FROM oven/bun:1.3.5-alpine AS runner
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/services/settings-svc/node_modules ./services/settings-svc/node_modules
COPY services/settings-svc ./services/settings-svc
WORKDIR /app/services/settings-svc
ENV PORT=5301
EXPOSE 5301
CMD ["bun", "src/server.ts"]
