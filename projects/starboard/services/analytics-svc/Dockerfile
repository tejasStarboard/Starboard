FROM oven/bun:1.3.5-alpine AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY projects/starboard/services/analytics-svc/package.json ./projects/starboard/services/analytics-svc/
RUN corepack enable && pnpm install --filter @workspace/analytics-svc... --frozen-lockfile

FROM oven/bun:1.3.5-alpine AS runner
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/projects/starboard/services/analytics-svc/node_modules ./projects/starboard/services/analytics-svc/node_modules
COPY projects/starboard/services/analytics-svc ./projects/starboard/services/analytics-svc
WORKDIR /app/projects/starboard/services/analytics-svc
ENV PORT=5307
EXPOSE 5307
CMD ["bun", "src/server.ts"]
