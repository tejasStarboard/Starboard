FROM oven/bun:1.3.5-alpine AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY projects/starboard/services/quotes-svc/package.json ./projects/starboard/services/quotes-svc/
RUN corepack enable && pnpm install --filter @workspace/quotes-svc... --frozen-lockfile

FROM oven/bun:1.3.5-alpine AS runner
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/projects/starboard/services/quotes-svc/node_modules ./projects/starboard/services/quotes-svc/node_modules
COPY projects/starboard/services/quotes-svc ./projects/starboard/services/quotes-svc
WORKDIR /app/projects/starboard/services/quotes-svc
ENV PORT=5300
EXPOSE 5300
CMD ["bun", "src/server.ts"]
