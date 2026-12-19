FROM oven/bun:1.3.5-alpine AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY projects/starboard/services/network-svc/package.json ./projects/starboard/services/network-svc/
RUN corepack enable && pnpm install --filter @workspace/network-svc... --frozen-lockfile

FROM oven/bun:1.3.5-alpine AS runner
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/projects/starboard/services/network-svc/node_modules ./projects/starboard/services/network-svc/node_modules
COPY projects/starboard/services/network-svc ./projects/starboard/services/network-svc
WORKDIR /app/projects/starboard/services/network-svc
ENV PORT=5305
EXPOSE 5305
CMD ["bun", "src/server.ts"]
