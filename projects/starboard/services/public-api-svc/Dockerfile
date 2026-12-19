FROM oven/bun:1.3.5-alpine AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY projects/starboard/services/public-api-svc/package.json ./projects/starboard/services/public-api-svc/
RUN corepack enable && pnpm install --filter @workspace/public-api-svc... --frozen-lockfile

FROM oven/bun:1.3.5-alpine AS runner
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/projects/starboard/services/public-api-svc/node_modules ./projects/starboard/services/public-api-svc/node_modules
COPY projects/starboard/services/public-api-svc ./projects/starboard/services/public-api-svc
WORKDIR /app/projects/starboard/services/public-api-svc
ENV PORT=5308
EXPOSE 5308
CMD ["bun", "src/server.ts"]
