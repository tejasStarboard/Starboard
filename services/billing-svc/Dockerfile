FROM oven/bun:1.3.5-alpine AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY services/billing-svc/package.json ./services/billing-svc/
RUN corepack enable && pnpm install --filter @workspace/billing-svc... --frozen-lockfile

FROM oven/bun:1.3.5-alpine AS runner
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/services/billing-svc/node_modules ./services/billing-svc/node_modules
COPY services/billing-svc ./services/billing-svc
WORKDIR /app/services/billing-svc
ENV PORT=5306
EXPOSE 5306
CMD ["bun", "src/server.ts"]
