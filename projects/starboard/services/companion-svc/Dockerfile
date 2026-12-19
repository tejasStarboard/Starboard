FROM oven/bun:1.3.5-alpine AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY projects/starboard/services/companion-svc/package.json ./projects/starboard/services/companion-svc/
RUN corepack enable && pnpm install --filter @workspace/companion-svc... --frozen-lockfile

FROM oven/bun:1.3.5-alpine AS runner
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/projects/starboard/services/companion-svc/node_modules ./projects/starboard/services/companion-svc/node_modules
COPY projects/starboard/services/companion-svc ./projects/starboard/services/companion-svc
WORKDIR /app/projects/starboard/services/companion-svc
ENV PORT=5309
EXPOSE 5309
CMD ["bun", "src/server.ts"]
