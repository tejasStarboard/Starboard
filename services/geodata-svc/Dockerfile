FROM oven/bun:1.3.5-alpine AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY services/geodata-svc/package.json ./services/geodata-svc/
COPY domains/geodata/package.json ./domains/geodata/
COPY modules/db/package.json ./modules/db/
RUN corepack enable && pnpm install --filter @workspace/geodata-svc... --frozen-lockfile

FROM oven/bun:1.3.5-alpine AS runner
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/services/geodata-svc/node_modules ./services/geodata-svc/node_modules
COPY services/geodata-svc ./services/geodata-svc
COPY domains/geodata ./domains/geodata
COPY modules/db ./modules/db
WORKDIR /app/services/geodata-svc
ENV PORT=5311
EXPOSE 5311
CMD ["bun", "src/server.ts"]
