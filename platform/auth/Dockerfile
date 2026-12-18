FROM oven/bun:1.3.5-alpine AS base
WORKDIR /app

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY internals ./internals
COPY modules ./modules
COPY platform ./platform

RUN npm install -g pnpm@11.25.0 && pnpm install --filter @workspace/platform-auth...

WORKDIR /app/platform/auth
RUN pnpm build
EXPOSE 5201
CMD ["bun", "dist/server.js"]
