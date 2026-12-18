FROM oven/bun:1.3.5-alpine AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY services/os-svc/package.json ./services/os-svc/
RUN corepack enable && pnpm install --filter @workspace/os-svc... --frozen-lockfile

FROM oven/bun:1.3.5-alpine AS runner
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/services/os-svc/node_modules ./services/os-svc/node_modules
COPY services/os-svc ./services/os-svc
WORKDIR /app/services/os-svc
ENV PORT=5304
EXPOSE 5304
CMD ["bun", "src/server.ts"]
