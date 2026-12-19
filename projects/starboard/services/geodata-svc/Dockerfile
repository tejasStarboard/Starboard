FROM oven/bun:1.3.5-alpine AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY projects/starboard/services/geodata-svc/package.json ./projects/starboard/services/geodata-svc/
COPY projects/starboard/domains/geodata/package.json ./projects/starboard/domains/geodata/
COPY modules/db/package.json ./modules/db/
RUN corepack enable && pnpm install --filter @workspace/geodata-svc... --frozen-lockfile

FROM oven/bun:1.3.5-alpine AS runner
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/projects/starboard/services/geodata-svc/node_modules ./projects/starboard/services/geodata-svc/node_modules
COPY projects/starboard/services/geodata-svc ./projects/starboard/services/geodata-svc
COPY projects/starboard/domains/geodata ./projects/starboard/domains/geodata
COPY modules/db ./modules/db
WORKDIR /app/projects/starboard/services/geodata-svc
ENV PORT=5311
EXPOSE 5311
CMD ["bun", "src/server.ts"]
