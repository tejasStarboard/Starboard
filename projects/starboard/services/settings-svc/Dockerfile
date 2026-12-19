FROM oven/bun:1.3.5-alpine AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY projects/starboard/services/settings-svc/package.json ./projects/starboard/services/settings-svc/
RUN corepack enable && pnpm install --filter @workspace/settings-svc... --frozen-lockfile

FROM oven/bun:1.3.5-alpine AS runner
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/projects/starboard/services/settings-svc/node_modules ./projects/starboard/services/settings-svc/node_modules
COPY projects/starboard/services/settings-svc ./projects/starboard/services/settings-svc
WORKDIR /app/projects/starboard/services/settings-svc
ENV PORT=5301
EXPOSE 5301
CMD ["bun", "src/server.ts"]
