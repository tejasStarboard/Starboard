FROM oven/bun:1.3.5-alpine AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY services/rate-management-svc/package.json ./services/rate-management-svc/
RUN corepack enable && pnpm install --filter @workspace/rate-management-svc... --frozen-lockfile

FROM oven/bun:1.3.5-alpine AS runner
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/services/rate-management-svc/node_modules ./services/rate-management-svc/node_modules
COPY services/rate-management-svc ./services/rate-management-svc
WORKDIR /app/services/rate-management-svc
ENV PORT=5302
EXPOSE 5302
CMD ["bun", "src/server.ts"]
