FROM oven/bun:1.3.5-alpine AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY services/crm-svc/package.json ./services/crm-svc/
RUN corepack enable && pnpm install --filter @workspace/crm-svc... --frozen-lockfile

FROM oven/bun:1.3.5-alpine AS runner
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/services/crm-svc/node_modules ./services/crm-svc/node_modules
COPY services/crm-svc ./services/crm-svc
WORKDIR /app/services/crm-svc
ENV PORT=5303
EXPOSE 5303
CMD ["bun", "src/server.ts"]
