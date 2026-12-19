FROM oven/bun:1.3.5-alpine AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY projects/starboard/services/crm-svc/package.json ./projects/starboard/services/crm-svc/
RUN corepack enable && pnpm install --filter @workspace/crm-svc... --frozen-lockfile

FROM oven/bun:1.3.5-alpine AS runner
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/projects/starboard/services/crm-svc/node_modules ./projects/starboard/services/crm-svc/node_modules
COPY projects/starboard/services/crm-svc ./projects/starboard/services/crm-svc
WORKDIR /app/projects/starboard/services/crm-svc
ENV PORT=5303
EXPOSE 5303
CMD ["bun", "src/server.ts"]
