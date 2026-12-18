FROM oven/bun:1.3.5-alpine AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY services/public-api-svc/package.json ./services/public-api-svc/
RUN corepack enable && pnpm install --filter @workspace/public-api-svc... --frozen-lockfile

FROM oven/bun:1.3.5-alpine AS runner
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/services/public-api-svc/node_modules ./services/public-api-svc/node_modules
COPY services/public-api-svc ./services/public-api-svc
WORKDIR /app/services/public-api-svc
ENV PORT=5308
EXPOSE 5308
CMD ["bun", "src/server.ts"]
