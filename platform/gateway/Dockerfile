FROM oven/bun:1.3.5-alpine AS base
WORKDIR /app

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY internals ./internals
COPY modules ./modules
COPY platform ./platform

RUN npm install -g pnpm@11.25.0 && pnpm install --filter @workspace/gateway...

WORKDIR /app/platform/gateway
RUN pnpm build
EXPOSE 5200
CMD ["bun", "dist/server.js"]
