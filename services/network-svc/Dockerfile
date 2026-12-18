FROM oven/bun:1.3.5-alpine AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY services/network-svc/package.json ./services/network-svc/
RUN corepack enable && pnpm install --filter @workspace/network-svc... --frozen-lockfile

FROM oven/bun:1.3.5-alpine AS runner
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/services/network-svc/node_modules ./services/network-svc/node_modules
COPY services/network-svc ./services/network-svc
WORKDIR /app/services/network-svc
ENV PORT=5305
EXPOSE 5305
CMD ["bun", "src/server.ts"]
