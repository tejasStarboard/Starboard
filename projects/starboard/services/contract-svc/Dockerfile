FROM oven/bun:1.3.5-alpine AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY projects/starboard/services/contract-svc/package.json ./projects/starboard/services/contract-svc/
RUN corepack enable && pnpm install --filter @workspace/contract-svc... --frozen-lockfile

FROM oven/bun:1.3.5-alpine AS runner
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/projects/starboard/services/contract-svc/node_modules ./projects/starboard/services/contract-svc/node_modules
COPY projects/starboard/services/contract-svc ./projects/starboard/services/contract-svc
WORKDIR /app/projects/starboard/services/contract-svc
ENV PORT=5302
EXPOSE 5302
CMD ["bun", "src/server.ts"]
