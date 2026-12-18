FROM oven/bun:1.3.5-alpine AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY services/companion-svc/package.json ./services/companion-svc/
RUN corepack enable && pnpm install --filter @workspace/companion-svc... --frozen-lockfile

FROM oven/bun:1.3.5-alpine AS runner
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/services/companion-svc/node_modules ./services/companion-svc/node_modules
COPY services/companion-svc ./services/companion-svc
WORKDIR /app/services/companion-svc
ENV PORT=5309
EXPOSE 5309
CMD ["bun", "src/server.ts"]
